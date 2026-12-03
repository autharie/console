export const ID = {
  org: {
    acmeSante: '7c1d2f40-3a5b-4e8c-9b61-0a2f5d8e1c01',
    acmeLabs: '7c1d2f40-3a5b-4e8c-9b61-0a2f5d8e1c02',
  },
  dep: {
    acmeProd: '2b9e4a10-6d3c-4f7a-8e52-1c0b9a7d3e01',
    partnersPortal: '2b9e4a10-6d3c-4f7a-8e52-1c0b9a7d3e02',
    acmeStaging: '2b9e4a10-6d3c-4f7a-8e52-1c0b9a7d3e03',
    acmeEu: '2b9e4a10-6d3c-4f7a-8e52-1c0b9a7d3e04',
  },
  realm: {
    customers: '5e8a1c30-9b2d-4a6f-b7c4-3d1e0f2a8b01',
    staff: '5e8a1c30-9b2d-4a6f-b7c4-3d1e0f2a8b02',
  },
  dataPlane: {
    frPar1: '9a4f7d20-1e6b-4c8a-a3d5-7b2c0e9f4a01',
    nlAms1: '9a4f7d20-1e6b-4c8a-a3d5-7b2c0e9f4a02',
    deFra1: '9a4f7d20-1e6b-4c8a-a3d5-7b2c0e9f4a03',
    cliniqueSudK3s: '9a4f7d20-1e6b-4c8a-a3d5-7b2c0e9f4a04',
  },
  tenant: {
    acmeSante: '7c1d2f40-3a5b-4e8c-9b61-0a2f5d8e1c01',
    cliniqueSud: '3d6b9e50-2f1a-4b7c-8d94-5e0a1c7f2b02',
    mutuelleHorizon: '3d6b9e50-2f1a-4b7c-8d94-5e0a1c7f2b03',
    kineConnect: '3d6b9e50-2f1a-4b7c-8d94-5e0a1c7f2b04',
    pharmalib: '3d6b9e50-2f1a-4b7c-8d94-5e0a1c7f2b05',
    oldLabs: '3d6b9e50-2f1a-4b7c-8d94-5e0a1c7f2b06',
  },
  app: [
    '4c7e0b60-8a3d-4d1f-9e25-6f1b2a8c3d01',
    '4c7e0b60-8a3d-4d1f-9e25-6f1b2a8c3d02',
    '4c7e0b60-8a3d-4d1f-9e25-6f1b2a8c3d03',
    '4c7e0b60-8a3d-4d1f-9e25-6f1b2a8c3d04',
  ],
  hook: {
    wh1: '6f2a8d70-4b9c-4e3a-8c16-2a7d0e5b9f01',
    wh2: '6f2a8d70-4b9c-4e3a-8c16-2a7d0e5b9f02',
  },
} as const

export const userId = (index: number) =>
  `8e1b5c90-7d4a-4f2e-a6b3-0c9d1e4f7a${index.toString(16).padStart(2, '0')}`
