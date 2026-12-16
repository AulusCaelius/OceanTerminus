// Three.js metres, [x,z]. No y values or timing shortcuts: the actual walking
// controller follows the terrain. Each branch includes its departure point.
export const plaza=[1.30,10.81]
export const east=[
  plaza,[1.30,10.08],[12,10.08],[19,12.55],[26,12.55],[36,9.80],[42,9.80],
]
export const west=[
  plaza,[-.50,10.08],[-.50,9.15],[-12,9.15],[-19.875,9.625],[-27,11],
]
export const lookout=[-66,84.5]
export const tower=[-73.10,86]
export const beacon=[
  west.at(-1),[-26.25,22],[-20.125,25.125],[-21,31.25],[-30.125,31.75],
  [-32.625,35.50],[-34.25,36.25],[-50.25,67.125],lookout,tower,
]
// One uninterrupted east-to-west traverse, ending beside the Sea Candle plinth.
// From the plaza use either east.slice(1), or west.slice(1) then beacon.slice(1).
export const coast=[...east].reverse().concat(west.slice(1),beacon.slice(1))
