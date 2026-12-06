export const ADMIN_CLIENT_ID = 'autharie-admin'

export const REPLACE_WARNING =
  'Generating replaces any admin access issued before. The previous secret stops working.'

const apiOf = (host: string) => `https://${host}/api`

export const tokenUrlOf = (host: string): string =>
  `${apiOf(host)}/realms/master/protocol/openid-connect/token`

export function curlCommands(host: string): string {
  const api = apiOf(host)

  return [
    '# 1. Get an admin token',
    `TOKEN=$(curl -s '${tokenUrlOf(host)}' \\`,
    '  -d grant_type=client_credentials \\',
    `  -d client_id=${ADMIN_CLIENT_ID} \\`,
    '  --data-urlencode "client_secret=$CLIENT_SECRET" | jq -r .access_token)',
    '',
    '# 2. Create the user',
    `USER_ID=$(curl -s -X POST '${api}/realms/master/users' \\`,
    '  -H "Authorization: Bearer $TOKEN" -H \'Content-Type: application/json\' \\',
    '  -d "$(jq -n --arg email "$EMAIL" \'{username: $email, email: $email, email_verified: true}\')" \\',
    '  | jq -r .data.id)',
    '',
    '# 3. Set its password',
    `curl -s -X PUT "${api}/realms/master/users/$USER_ID/reset-password" \\`,
    '  -H "Authorization: Bearer $TOKEN" -H \'Content-Type: application/json\' \\',
    '  -d "$(jq -n --arg value "$PASSWORD" \'{value: $value, temporary: false, credential_type: "password"}\')"',
    '',
    `# 4. Give it the ${ADMIN_CLIENT_ID} role`,
    `ROLE_ID=$(curl -s '${api}/realms/master/roles?qualified_name=${ADMIN_CLIENT_ID}&scope=realm' \\`,
    '  -H "Authorization: Bearer $TOKEN" | jq -r \'.data[0].id\')',
    `curl -s -X POST "${api}/realms/master/users/$USER_ID/roles/$ROLE_ID" \\`,
    '  -H "Authorization: Bearer $TOKEN"',
  ].join('\n')
}
