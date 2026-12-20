import { MathUtils, type PerspectiveCamera } from 'three'
import { interpolate, type Point, type View } from './cameras'
import { cycleLength, service } from './world/rail'
import { stations } from './world/loopRoute'

function lens(eye: Point, aim: Point, fov: number): View {
  return { id: 'film', name: '', jp: '', eye, aim, fov }
}

type Shot = [number, string, View, View, boolean?]

const first = lens([23.2, 3.32, -13.1], [5.6, 2.65, 0.46], 34)
const sk02 = stations[1]
const sk03 = stations[2]
const sk04 = stations[3]
const sk05 = stations[4]

// Shot boundaries follow the 210 s island-loop cycle.
// Opening SK01 shots (0..21 s) remain compatible with filmAt(t) QA checks.
// In tracking shots (`moving = true`), eye/aim are offsets in the train's centerline frame
// (local -X = forward along track, local +Z = inland/platform side, local -Z = sea side).
export const film: Shot[] = [
  [0, '海边站台', first, lens([21, 2.7, -12], [6, 2.6, 1.31], 36)],
  [7, '木造站房', lens([4.38, 2.17, 0.59], [2.81, 2.64, 3.88], 56), lens([3.09, 2.05, 0.4], [1.83, 2.78, 3.95], 65)],
  [11, '候车厅', lens([1.47, 2.34, 7.17], [1.22, 2.12, 4.10], 70), lens([1.28, 2.32, 4.81], [0.29, 2.00, 0.2], 59)],
  [16, '发车铃', lens([1.92, 1.74, 1.57], [-1.2, 1.97, -0.49], 57), lens([2.89, 2.13, 1.2], [-1.82, 1.88, -0.49], 53)],
  [21, '出发', lens([3.25, 1.35, -5.18], [-1.68, 1.99, -0.96], 45), lens([1.04, 2.64, -6.84], [-11, 2.49, -0.7], 49)],
  // SK02 白砂松湾 coastal causeway
  [29, '白砂松湾海堤', lens([18, 3.4, -15], [0, 2.1, 0], 42), lens([12, 2.4, -13], [-2, 2.0, 0], 40), true],
  [38, '白砂松湾停靠', lens(sk02.viewEye, sk02.viewAim, sk02.viewFov), lens([sk02.pos[0] + 15, 2.8, sk02.pos[2] - 18], [sk02.pos[0] - 2, 2.2, sk02.pos[2] + 1.2], 38)],
  // NW arc + window ride
  [48, '海湾栈桥', lens([12, 4.8, -22], [-3, 2.1, 0], 36), lens([16, 6.2, -26], [-2, 2.0, 1], 40), true],
  [57, '车窗观海', lens([5.4, 2.34, 0.34], [2.4, 2.2, -10.5], 64), lens([5.4, 2.34, 0.34], [0.8, 2.15, -11], 62), true],
  // SK03 望海灯塔港 lighthouse & ferry port
  [65, '望海灯塔港', lens([sk03.pos[0] - 32, 6.2, sk03.pos[2] - 28], [sk03.pos[0] + 12, 4.2, sk03.pos[2] + 6], 40), lens(sk03.viewEye, sk03.viewAim, sk03.viewFov)],
  [82, '离港汽笛', lens([sk03.pos[0] - 22, 2.6, sk03.pos[2] + 16], [sk03.pos[0] + 2, 2.6, sk03.pos[2] + 26], 44), lens([sk03.pos[0] - 26, 3.8, sk03.pos[2] + 34], [sk03.pos[0] + 10, 4.0, sk03.pos[2] + 44], 42)],
  // NE arc sweep toward Hanamigaoka
  [92, '碧海弯道', lens([20, 7.5, -24], [-4, 2.0, 0], 38), lens([14, 4.2, -19], [-2, 2.1, 0], 42), true],
  [102, '花见丘远望', lens([sk04.pos[0] - 48, 15, sk04.pos[2] - 46], [sk04.pos[0] + 2, 8, sk04.pos[2] + 36], 40), lens(sk04.viewEye, sk04.viewAim, sk04.viewFov)],
  // SK04 风铃花见丘
  [114, '风铃花见丘', lens(sk04.viewEye, sk04.viewAim, sk04.viewFov), lens([sk04.pos[0] + 22, 5.2, sk04.pos[2] + 24], [sk04.pos[0] - 4, 3.2, sk04.pos[2] + 38], 42)],
  [129, '樱坡俯瞰', lens([11, 2.9, -15], [-2, 2.1, 0], 40), lens([18, 5.4, -22], [-3, 2.2, 0], 38), true],
  // SE arc + warm cabin window ride
  [140, '东海长桥', lens([5.4, 2.34, 0.34], [1.2, 2.2, -11], 62), lens([5.4, 2.34, 0.34], [-1.8, 2.15, -10.5], 60), true],
  [151, '接近浮波海境', lens([17, 2.2, -15], [-2, 2.1, 0], 38), lens([13, 2.6, -12], [-1, 2.1, 0], 40), true],
  // SK05 浮波海境 (hero over-water station)
  [160, '浮波海境', lens([sk05.pos[0] + 24, 2.6, sk05.pos[2] + 22], [sk05.pos[0] - 1.5, 2.4, sk05.pos[2] + 1], 39), lens([sk05.pos[0] + 20, 3.4, sk05.pos[2] - 16], [sk05.pos[0] - 1.5, 2.3, sk05.pos[2] - 1], 35)],
  [176, '水上离站', lens([14, 3.1, -18], [-2, 2.1, 0], 36), lens([18, 5.8, -22], [-3, 2.0, 0], 38), true],
  // SW arc returning past East Arm into SK01
  [186, '归途全景', lens([79, 66, -92], [-13.5, 3.8, 49], 39), lens([51, 46, -80], [-6, 3.5, 38], 42)],
  [196, '樱海归来', lens([16.78, 3.81, -11.43], [-1.37, 2.39, 0.32], 33), first],
]

const dolly = new Map(film.map(([at, , a, b]) => [at, [structuredClone(a), structuredClone(b)]]))

function applyTrainFrame(target: Point, local: Point, x: number, z: number, yaw: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw)
  target[0] = x + local[0] * c + local[2] * s
  target[1] = local[1]
  target[2] = z - local[0] * s + local[2] * c
}

export function filmFrame(camera: PerspectiveCamera, seconds: number) {
  const t = MathUtils.euclideanModulo(seconds, cycleLength)
  let index = 0
  for (let i = 1; i < film.length; i++) if (t >= film[i][0]) index = i
  const [at, name, a, b, moving] = film[index]
  const u = (t - at) / ((film[index + 1]?.[0] ?? cycleLength) - at)
  const eased = 0.59 * u + 0.41 * u * u * (3 - 2 * u)
  const [from, to] = dolly.get(at)!
  if (moving) {
    const run = service(t + 5)
    applyTrainFrame(from.eye, a.eye, run.x, run.z, run.yaw)
    applyTrainFrame(to.eye, b.eye, run.x, run.z, run.yaw)
    applyTrainFrame(from.aim, a.aim, run.x, run.z, run.yaw)
    applyTrainFrame(to.aim, b.aim, run.x, run.z, run.yaw)
  }
  interpolate(camera, from, to, eased)
  return { index, name, t }
}
