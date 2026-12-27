import { element } from './dom.ts';

const COLORS = ['#0b57c2', '#ffb020', '#e5484d', '#30a46c', '#8e4ec6'];
const PIECES = 150;
const FRAMES = 200;
const FRAME_TIME = 16.7;

const newPiece = () => ({
  x: innerWidth / 2,
  y: innerHeight * 0.45,
  speedX: (Math.random() - 0.5) * 16,
  speedY: -Math.random() * 16 - 4,
  turn: Math.random() * 6,
  color: COLORS[Math.floor(Math.random() * COLORS.length)] ?? '#0b57c2',
});

type Piece = ReturnType<typeof newPiece>;

const move = (piece: Piece, step: number): Piece => ({
  ...piece,
  x: piece.x + piece.speedX * step,
  y: piece.y + piece.speedY * step,
  speedY: piece.speedY + 0.4 * step,
  turn: piece.turn + 0.15 * step,
});

function drawPiece(context: CanvasRenderingContext2D, piece: Piece): void {
  context.save();
  context.translate(piece.x, piece.y);
  context.rotate(piece.turn);
  context.fillStyle = piece.color;
  context.fillRect(-5, -3, 10, 6);
  context.restore();
}

export function throwConfetti(): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = element('canvas', {
    className: 'confetti',
    width: innerWidth,
    height: innerHeight,
    ariaHidden: 'true',
  });
  const context = canvas.getContext('2d');
  if (!context) return;
  document.body.append(canvas);

  const frame = (pieces: Piece[], last: number, passed: number): void => {
    requestAnimationFrame((now) => {
      const step = Math.min(3, Math.max(0, now - last) / FRAME_TIME);
      if (passed > FRAMES) return canvas.remove();
      context.clearRect(0, 0, canvas.width, canvas.height);
      const moved = pieces.map((piece) => move(piece, step));
      moved.forEach((piece) => drawPiece(context, piece));
      frame(moved, now, passed + step);
    });
  };
  frame(Array.from({ length: PIECES }, newPiece), performance.now(), 0);
}
