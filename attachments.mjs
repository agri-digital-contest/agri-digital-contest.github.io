import {createHash} from 'node:crypto'

const signatures = {
  jpg: 'ffd8ff', png: '89504e470d0a1a0a', webp: '52494646',
  pdf: '255044462d', docx: '504b0304'
}

export function unpack(file) {
  const ext = file.name.split('.').pop().toLowerCase().replace(/^jpeg$/, 'jpg')
  const bytes = Buffer.from(file.bytes, 'base64')
  if (!Object.hasOwn(signatures, ext) || bytes.length > 5 * 1024 ** 2 ||
      !bytes.toString('hex', 0, 8).startsWith(signatures[ext]) ||
      (ext === 'webp' && bytes.toString('ascii', 8, 12) !== 'WEBP') ||
      (ext === 'docx' && (!bytes.includes('word/document.xml') || bytes.includes('vbaProject.bin')))) {
    throw Error('形式または容量を確認してください。1件5MBまでの画像・PDF・Word（.docx）を使用できます。')
  }
  const hash = createHash('sha256').update(bytes).digest('hex')
  return {path: 'assets/uploads/' + hash + '.' + ext, bytes, image: !['pdf','docx'].includes(ext)}
}

export function collectFiles(editions) {
  const files = {}
  let total = 0
  for (const edition of Object.values(editions)) {
    for (const [section, rows] of Object.entries(edition)) {
      if (!Array.isArray(rows)) continue
      for (const row of rows) {
        for (const file of row.attachments || []) {
          const item = unpack(file)
          if (section === 'topSchools' && (!item.image || row.attachments.length > 1)) {
            throw Error('背景写真は1枚だけ選択してください。')
          }
          total += item.bytes.length
          if (total > 8 * 1024 ** 2) throw Error('全年度の添付合計は8MBまでです。')
          files[item.path] = item.bytes
        }
      }
    }
  }
  return files
}
