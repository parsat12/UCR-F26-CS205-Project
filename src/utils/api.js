export async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'wellness', ...options.headers },
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}
