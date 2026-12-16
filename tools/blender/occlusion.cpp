// Offline local visibility. Metres, Y-up. BVH traversal is independent of worker count.
// Input streams and the public format are documented by occlusion.mjs and docs/BLENDER.md.
#include <algorithm>
#include <array>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <thread>
#include <vector>

using U = uint32_t;
constexpr float INF = std::numeric_limits<float>::infinity();
constexpr float LIMIT = .86f;    // outer radius
constexpr float FULL = .025f;    // full occlusion through first 25 mm
constexpr float OFFSET = .003f;  // avoid self-intersection
constexpr int GROUPS = 4;
constexpr int BINS = 12;
constexpr U SKIP = 255;

struct Vec {
    float x,y,z;
    float operator[](int i) const { return i==0 ? x : i==1 ? y : z; }
    Vec operator+(Vec v) const { return {x+v.x,y+v.y,z+v.z}; }
    Vec operator-(Vec v) const { return {x-v.x,y-v.y,z-v.z}; }
    Vec operator*(float f) const { return {x*f,y*f,z*f}; }
    float dot(Vec v) const { return x*v.x+y*v.y+z*v.z; }
    Vec cross(Vec v) const { return {y*v.z-z*v.y, z*v.x-x*v.z, x*v.y-y*v.x}; }
    Vec unit() const { return *this * (1.f/std::sqrt(dot(*this))); }
};
static_assert(sizeof(Vec)==12);
struct Ray { Vec origin, dir, inv; };
struct Sample { Vec p, n; U group; };
struct Face {
    Vec a,b,c;
    Vec centre() const { return (a+b+c)*(1.f/3.f); }
};
struct Triangle {
    Vec a, u, v;
    explicit Triangle(const Face &f) : a(f.a), u(f.b-f.a), v(f.c-f.a) {}
    // Two-sided nearest-hit intersection. The intervals are deliberately short.
    inline void test(const Ray &r,float &nearest) const {
        Vec q=r.dir.cross(v);
        float det=q.dot(u);
        if (std::abs(det)<1e-11f) return;
        Vec t=r.origin-a;
        float x=t.dot(q)/det;
        if (x<0 || x>1) return;
        Vec p=t.cross(u);
        float y=r.dir.dot(p)/det;
        if (y<0 || x+y>1) return;
        float d=v.dot(p)/det;
        if (d>.0005f && d<nearest) nearest=d;
    }
};
struct Bounds {
    Vec lo={INF,INF,INF}, hi={-INF,-INF,-INF};
    inline void add(Vec p) {
        lo={std::min(lo.x,p.x),std::min(lo.y,p.y),std::min(lo.z,p.z)};
        hi={std::max(hi.x,p.x),std::max(hi.y,p.y),std::max(hi.z,p.z)};
    }
    void add(const Face &f) { add(f.a); add(f.b); add(f.c); }
    void add(const Bounds &b) { if (b.hi.x>=b.lo.x) { add(b.lo); add(b.hi); } }
    float area() const {
        if(hi.x<lo.x) return 0;
        Vec s=hi-lo;
        return s.x*s.y+s.y*s.z+s.z*s.x;
    }
    inline float hit(const Ray &r,float far) const {
        Vec p=lo-r.origin,q=hi-r.origin;
        float x=p.x*r.inv.x,X=q.x*r.inv.x;
        float y=p.y*r.inv.y,Y=q.y*r.inv.y;
        float z=p.z*r.inv.z,Z=q.z*r.inv.z;
        float t0=std::max(std::max(0.f,std::min(x,X)),std::max(std::min(y,Y),std::min(z,Z)));
        float t1=std::min(std::min(far,std::max(x,X)),std::min(std::max(y,Y),std::max(z,Z)));
        return t0<=t1 ? t0 : INF;
    }
};
struct Node { Bounds box; U begin=0, count=0; };
struct Tree {
    std::vector<Node> nodes;
    std::vector<Triangle> triangles;

    void split(std::vector<Face> &src,U id,U begin,U end,int depth) {
        Bounds centres, world;
        for(U i=begin;i<end;i++) { centres.add(src[i].centre()); world.add(src[i]); }
        nodes[id].box=world;
        const U n=end-begin;
        float cost=world.area()*n;
        int cut=-1,axis=-1;
        float multiplier=0;
        if(n>6 && depth<48) {
            for(int k=0;k<3;k++) {
                float extent=centres.hi[k]-centres.lo[k];
                if(extent<1e-6f) continue;
                float scale=BINS/extent;
                std::array<Bounds,BINS> bin;
                int counts[BINS]={};
                for(U i=begin;i<end;i++) {
                    int j=std::clamp(int((src[i].centre()[k]-centres.lo[k])*scale),0,BINS-1);
                    counts[j]++;
                    bin[j].add(src[i]);
                }
                Bounds left,right;
                float rightCost[BINS]={};
                int ln=0,rn=0;
                for(int j=BINS-1;j>=1;j--) {
                    right.add(bin[j]); rn+=counts[j]; rightCost[j]=right.area()*rn;
                }
                for(int j=0;j<BINS-1;j++) {
                    left.add(bin[j]); ln+=counts[j];
                    if(ln==0 || ln==int(n)) continue;
                    float candidate=world.area()*.5f+left.area()*ln+rightCost[j+1];
                    if(candidate<cost) {cost=candidate; cut=j; axis=k; multiplier=scale;}
                }
            }
        }
        if(axis<0) {
            nodes[id].begin=begin;
            nodes[id].count=n;
            return;
        }
        auto pivot=std::partition(src.begin()+begin,src.begin()+end,[&](const Face &f) {
            return int((f.centre()[axis]-centres.lo[axis])*multiplier)<=cut;
        });
        U mid=U(pivot-src.begin());
        if(mid<=begin || mid>=end) throw std::runtime_error("Invalid BVH partition");
        U children=U(nodes.size());
        nodes[id].begin=children;
        nodes.resize(children+2);
        split(src,children,begin,mid,depth+1);
        split(src,children+1,mid,end,depth+1);
    }
    void build(std::vector<Face> src) {
        if(src.empty()) return;
        nodes.reserve(src.size());
        nodes.emplace_back();
        split(src,0,0,U(src.size()),0);
        triangles.reserve(src.size());
        for(const Face &f:src) triangles.emplace_back(f);
    }
    inline float nearest(Vec p, Vec dir) const {
        auto inv=[](float v) { return 1.f/(std::abs(v)<1e-12f ? 1e-12f : v); };
        Ray r={p,dir,{inv(dir.x),inv(dir.y),inv(dir.z)}};
        float d=LIMIT;
        if(nodes.empty() || nodes[0].box.hit(r,d)>d) return d;
        struct Candidate { U id; float near; } stack[52];
        stack[0]={0,0.f};
        int size=1;
        while(size) {
            Candidate next=stack[--size];
            if(next.near>=d) continue;
            const Node &node=nodes[next.id];
            if(node.count) {
                for(U j=node.begin;j<node.begin+node.count;j++) {
                    triangles[j].test(r,d);
                    if(d<=FULL) return d;
                }
            } else {
                U a=node.begin,b=a+1;
                float t=nodes[a].box.hit(r,d),s=nodes[b].box.hit(r,d);
                if(t>s){std::swap(a,b);std::swap(t,s);}
                if(s<d)stack[size++]={b,s};
                if(t<d)stack[size++]={a,t};
            }
        }
        return d;
    }
};

std::vector<Vec> hemisphere(int rays) {
    std::vector<Vec> pattern;
    constexpr double golden=2.399963229728653;
    for(int i=0;i<rays;i++) {
        // Equal-area disk lifted to the cosine-weighted upper hemisphere.
        double q=(i+.5)/rays, radial=std::sqrt(q);
        pattern.push_back({float(radial*std::cos(i*golden)),float(radial*std::sin(i*golden)),
                           float(std::sqrt(1-q))});
    }
    return pattern;
}
uint8_t visibility(const Tree &tree,Vec p,Vec n,const std::vector<Vec> &pattern) {
    Vec u=(std::abs(n.y)>.95f ? Vec{1,0,0} : Vec{0,1,0}).cross(n).unit();
    Vec v=n.cross(u);
    // Smooth deterministic phase, identical at coincident corners of adjacent submeshes.
    float phase=p.dot({1.83f,2.21f,1.01f});
    float cs=std::cos(phase),sn=std::sin(phase);
    Vec t=u*cs+v*sn, b=v*cs-u*sn;
    p=p+n*OFFSET;
    float visible=0;
    for(Vec q:pattern) {
        float d=tree.nearest(p,t*q.x+b*q.y+n*q.z);
        float x=std::max(0.f,(d-FULL)/(LIMIT-FULL));
        visible+=x*x*(3-2*x);
    }
    return uint8_t(std::clamp(int(visible*(255.f/pattern.size())+.5f),0,255));
}

void test() {
    auto rays=hemisphere(128);
    auto wall=[&](float x,float y) {
        Vec a{x,y,-4}, b{4,y,-4}, c{4,y,4}, d{x,y,4};
        Tree t;
        t.build({{a,b,c},{c,d,a}});
        return int(visibility(t,{0,0,0},{0,1,0},rays));
    };
    int open=wall(-4,0), close=wall(-4,.01f), half=wall(0,.01f), far=wall(-4,1.2f);
    if(open!=255 || close>3 || std::abs(half-128)>5 || far!=255)
        throw std::runtime_error("Ray reference tests failed");
    std::cerr<<"Reference floor/overhang/half/far "<<open<<" "<<close<<" "<<half<<" "<<far<<"\n";

    // Verify that BVH traversal agrees with a brute-force scan for both hits and misses.
    std::vector<Face> patches;
    for(int i=-6;i<=6;i++) for(int j=-6;j<=6;j++) {
        float x=i*.12f,z=j*.12f,y=.1f+.025f*((i*i+j*j)%11);
        patches.push_back({{x,y,z},{x+.09f,y,z},{x,y,z+.12f}});
    }
    Tree tree;
    tree.build(patches);
    int hits=0;
    for(Vec q:rays) {
        Ray r={{0,0,0},q,{}};
        float brute=LIMIT;
        for(const auto &face:patches) Triangle(face).test(r,brute);
        if(brute<LIMIT) hits++;
        if(std::abs(brute-tree.nearest(r.origin,r.dir))>1e-6f)
            throw std::runtime_error("BVH and brute force disagree");
    }
    if(tree.nodes.size()<3 || !hits || hits==int(rays.size()))
        throw std::runtime_error("Insufficient BVH test coverage");
    std::cerr<<"Verified "<<rays.size()<<" BVH rays ("<<hits<<" hits) against brute force\n";
}

template<typename T> void read(std::istream &in,T *v,size_t count=1) {
    in.read(reinterpret_cast<char*>(v),sizeof(T)*count);
    if (!in) throw std::runtime_error("Unexpected geometry EOF");
}
int main(int argc,char **argv) try {
    if(argc==2 && std::string(argv[1])=="--test") { test(); return 0; }
    if(argc!=5) throw std::runtime_error("Expected: input output rays threads");
    int rays=std::stoi(argv[3]), workers=std::stoi(argv[4]);
    if(rays<8 || rays>512 || workers<1 || workers>8) throw std::runtime_error("Invalid budget");
    test();
    auto pattern=hemisphere(rays);
    std::ifstream in(argv[1],std::ios::binary);
    std::array<Tree,GROUPS> trees;
    std::array<std::vector<Face>,GROUPS> faces;
    std::vector<Sample> samples;
    U chunks;
    read(in,&chunks);
    for(U k=0;k<chunks;k++) {
        U info[4]; read(in,info,4);
        auto [group,flags,n,m]=info;
        if(group>=GROUPS || n>5000000 || m>15000000 || m%3) throw std::runtime_error("Invalid primitive");
        std::vector<Vec> pos(n),normal(n);
        std::vector<U> indices(m);
        read(in,pos.data(),n); read(in,normal.data(),n); read(in,indices.data(),m);
        for(U i=0;i<n;i++) samples.push_back({pos[i],normal[i].unit(),(flags&1)?group:SKIP});
        if(flags&2) for(U i=0;i<m;i+=3)
            faces[group].push_back({pos.at(indices[i]),pos.at(indices[i+1]),pos.at(indices[i+2])});
    }
    for(U g=0;g<GROUPS;g++) {
        trees[g].build(std::move(faces[g]));
        std::cerr<<"Group "<<g<<" triangles "<<trees[g].triangles.size()<<" BVH "<<trees[g].nodes.size()<<"\n";
    }
    std::atomic<U> counter=0;
    constexpr U block=256;
    std::vector<uint8_t> result(samples.size(),255);
    std::vector<std::thread> pool;
    for(int worker=0;worker<workers;worker++) pool.emplace_back([&]() {
        for(;;) {
            U begin=counter.fetch_add(block,std::memory_order_relaxed);
            if(begin>=samples.size()) break;
            U end=std::min(U(samples.size()),begin+block);
            for(U i=begin;i<end;i++) {
                const Sample &s=samples[i];
                if(s.group!=SKIP) result[i]=visibility(trees[s.group],s.p,s.n,pattern);
            }
        }
    });
    for(auto &thread:pool) thread.join();
    std::ofstream out(argv[2],std::ios::binary);
    out.write(reinterpret_cast<const char*>(result.data()),result.size());
    if(!out) throw std::runtime_error("Output write failed");
    return 0;
} catch (const std::exception &e) {
    std::cerr<<e.what()<<"\n";
    return 1;
}
