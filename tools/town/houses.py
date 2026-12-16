"""Read the stage 10 plan as literals only. Never import or execute the original scripts."""
import ast
import pathlib
import json

root=pathlib.Path(__file__).resolve().parents[2]
tree=ast.parse((root/'scripts/mod_environment.py').read_text())
assignment=next(node for node in ast.walk(tree) if isinstance(node,ast.Assign)
                and isinstance(node.targets[0],ast.Name) and node.targets[0].id=='machiya_specs')
plan=ast.literal_eval(assignment.value)
assert len(plan)==26
data=[[x,-y,w,d,levels,yaw] for x,y,w,d,levels,yaw,*extra in plan]
(root/'realtime/src/world/houses.ts').write_text(
  '// Stage 10 house centres, size, floors and yaw. Regenerate with python3 tools/town/houses.py.\n'
  'export const houses=[\n'+''.join('  '+json.dumps(row)+',\n' for row in data)+']\n')
