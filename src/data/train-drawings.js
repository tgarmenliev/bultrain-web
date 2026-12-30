// The train drawings in public/img/trains/<id>.svg and how wide each one is (all are 102 units high).
// The ids are shared with the API and the apps: an existing id never changes meaning. A drawing the server sends and
// this list does not have is simply not shown, so a new one is added here and in the folder together.
export const DRAWING_HEIGHT = 102
export const DRAWING_WIDTH = {
  'unit-10': 484,
  'unit-30': 686,
  'unit-31': 888,
  'unit-34': 1000,
  'unit-34-3': 762,
  'unit-35': 1532,
  'unit-35-4': 1048,
  'loco-44': 222,
  'loco-46': 256,
  'loco-75': 228,
  'loco-80': 250,
  'coach-red-2': 232,
  'coach-mid-2': 232,
  'coach-k21-2': 232,
  'coach-blue-2': 232,
  'coach-de-2': 232,
  'coach-red-1': 232,
  'coach-mid-1': 232,
  'coach-k21-1': 232,
  'coach-blue-1': 232,
  'coach-de-1': 232,
  'coach-75-2': 202,
  'coach-75-bistro': 202,
}

// How a trainset is called. Locomotives are shown by number only.
export const TRAINSET_NAME = {
  10: 'Siemens Desiro',
  30: 'Siemens Desiro',
  31: 'Siemens Desiro',
  34: 'Škoda RegioPanter',
  35: 'Alstom Coradia Stream',
}
