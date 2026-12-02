export const ORGANISATION_ID = 'org_ferrislabs'
export const ORGANISATION_NAME = 'FerrisLabs inc'
export const OWNER_ID = 'usr_baptiste'
export const CURRENT_USER = { name: 'baptiste', email: 'baptiste@ferrislabs.example' }

export const FEATURED_DEPLOYMENT_ID = 'dep_iam'

export const organisationPath = (path = '') => `/organisations/${ORGANISATION_ID}${path}`

export const deploymentPath = (deploymentId: string, path = '') =>
  organisationPath(`/deployments/${deploymentId}${path}`)
