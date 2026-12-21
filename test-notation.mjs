import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applyMoveOnBoard, coordToRC, initialBoard, isLegalMove } from './engine.js'

const client = readFileSync(new URL('./client.js', import.meta.url), 'utf8')
const marker = /\/\/ BEGIN XQ NOTATION([\s\S]*?)\/\/ END XQ NOTATION/
const source = client.match(marker)
assert.ok(source, 'The notation code must be surrounded by its extraction markers')
const glyphs = client.match(/const GLYPHS\s*=\s*\{[\s\S]*?^    \}/m)
const glyphOf = client.match(/    function glyphOf\(piece\) \{[\s\S]*?^    \}/m)
assert.ok(glyphs && glyphOf, 'Use the same glyphs as the board')
const { openingBoard, buildNotation, replayPosition, moveNotation } = new Function(
  glyphs[0] + '\n' + glyphOf[0] + source[1] +
  '\nreturn { openingBoard, buildNotation, replayPosition, moveNotation }',
)()

assert.deepEqual(openingBoard(), initialBoard())
const moves = [
  ['h2', 'e2', '炮二平五'],
  ['h9', 'g7', '马8进7'],
  ['e2', 'e6', '炮五进四'],
  ['g7', 'e6', '马7进5'],
]
let board = initialBoard()
const history = []
const snapshots = [board]
for (const [from, to] of moves) {
  const side = history.length % 2 === 0 ? 'red' : 'black'
  const fromRC = coordToRC(from)
  const toRC = coordToRC(to)
  assert.ok(isLegalMove(board, fromRC, toRC, side), from + ' -> ' + to)
  const result = applyMoveOnBoard(board, fromRC, toRC)
  history.push(Object.freeze({ side, from, to, capture: result.captured?.t ?? null }))
  board = result.board
  snapshots.push(board)
}

const game = Object.freeze({ board, history: Object.freeze(history), status: 'playing' })
assert.deepEqual(buildNotation(game), moves.map((move) => move[2]))
for (let ply = 0; ply <= history.length; ply += 1) {
  const position = replayPosition(game, ply)
  assert.deepEqual(position.board, snapshots[ply])
  assert.deepEqual(position.history, history.slice(0, ply))
  assert.equal(position.turn, ply % 2 === 0 ? 'red' : 'black')
  assert.deepEqual(position.lastMove, ply === 0 ? null : {
    from: coordToRC(history[ply - 1].from),
    to: coordToRC(history[ply - 1].to),
  })
  assert.notStrictEqual(position.board, snapshots[ply])
  if (ply) assert.notStrictEqual(position.history[0], history[0])
}
assert.deepEqual(replayPosition(game, -1).board, snapshots[0])
assert.deepEqual(replayPosition(game, 50).board, board)

for (const invalid of [null, { ...history[1], to: 'j7' }, { ...history[1], from: 'b4' }, { ...history[1], to: 'g9' }]) {
  const broken = { ...game, history: [history[0], invalid, ...history.slice(2)] }
  assert.deepEqual(buildNotation(broken), ['炮二平五', '—', '—', '—'])
  assert.deepEqual(replayPosition(broken, 4).board, snapshots[1])
}

const setup = Array.from({ length: 10 }, () => Array(9).fill(null))
const redPawn = { t: 'P', s: 'red' }
for (const row of [5, 6]) setup[row][7] = redPawn
const pawnMove = (row, col) => moveNotation(setup, redPawn, { row, col }, { row, col: col - 1 })
assert.equal(pawnMove(6, 7), '前兵平三')
assert.equal(pawnMove(5, 7), '后兵平三')
setup[7][7] = redPawn
assert.equal(pawnMove(6, 7), '中兵平三')
setup[5][5] = redPawn
setup[6][5] = redPawn
assert.equal(pawnMove(7, 7), '一兵平三')
assert.equal(pawnMove(5, 5), '五兵平五')
console.log('Notation and replay tests passed')
