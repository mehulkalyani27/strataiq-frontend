// Conservative local preview budget, independent of the historical upload endpoint.
export const MAX_MIB = 50

export async function validateFile(files: File[]) {
  if (files.length !== 1) throw Error('Choose one IFC file at a time.')
  const file = files[0]
  if (!/\.ifc$/i.test(file.name)) throw Error('Choose an uncompressed .ifc file.')
  if (!file.size) throw Error('This file is empty. Choose another IFC export.')
  if (file.size > MAX_MIB * 1024 ** 2) throw Error('Choose a smaller IFC export (up to ' + MAX_MIB + ' MiB).')
  const [head, tail] = await Promise.all([
    file.slice(0, 65536).text(), file.slice(-4096).text(),
  ])
  if (!/^\s*ISO-10303-21\s*;/i.test(head)) throw Error('This file does not have an IFC STEP header.')
  if (!/END-ISO-10303-21\s*;/i.test(tail) && !tail.includes('/*')) {
    throw Error('This file looks incomplete. Try exporting it again.')
  }
  return file
}
