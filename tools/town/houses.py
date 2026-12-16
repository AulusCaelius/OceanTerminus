"""Regenerate the TypeScript plan from public [x, z, width, depth, floors, yaw] rows."""
import pathlib,json
root=pathlib.Path(__file__).resolve().parents[2]
data=json.loads(pathlib.Path(__file__).with_suffix(".json").read_text())
assert len(data)==26 and all(len(row)==6 for row in data)
(root/'realtime/src/world/houses.ts').write_text(
  '// Stage 10 house centres, size, floors and yaw. Regenerate with python3 tools/town/houses.py.\n'
  'export const houses=[\n'+''.join('  '+json.dumps(row)+',\n' for row in data)+']\n')
