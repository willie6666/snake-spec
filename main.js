// Snake-114 main.js
const GRID_SIZE = 30;

const board = document.getElementById('gameBoard');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const scoreEl = document.getElementById('score');

let snake = [];
let direction = null;
let nextDirection = null;
let food = null;
let score = 0;
let speed = 200;
let gameInterval = null;
let isRunning = false;

// Cache cells for faster drawing
const cells = Array.from({length: GRID_SIZE}, () => Array(GRID_SIZE).fill(null));

function initBoard(){
  board.innerHTML = '';
  board.style.setProperty('--grid', GRID_SIZE);
  for(let y=0;y<GRID_SIZE;y++){
    for(let x=0;x<GRID_SIZE;x++){
      const d = document.createElement('div');
      d.className = 'cell';
      d.dataset.x = x;
      d.dataset.y = y;
      board.appendChild(d);
      cells[y][x] = d;
    }
  }
}

function randomInt(max){ return Math.floor(Math.random()*max); }

function randomFood(){
  // pick a random empty cell to avoid placing food on the snake
  const empties = [];
  for(let y=0;y<GRID_SIZE;y++){
    for(let x=0;x<GRID_SIZE;x++){
      if(!isCollision({x,y}, /*ignoreTail*/ false, /*treatTailAsEmpty*/ false)){
        empties.push({x,y});
      }
    }
  }
  if(empties.length===0) return null;
  return empties[randomInt(empties.length)];
}

function wrapPosition(pos){
  let {x,y} = pos;
  if(x < 0) x = GRID_SIZE - 1;
  if(x >= GRID_SIZE) x = 0;
  if(y < 0) y = GRID_SIZE - 1;
  if(y >= GRID_SIZE) y = 0;
  return {x,y};
}

function isEqual(a,b){ return a && b && a.x===b.x && a.y===b.y; }

function isCollision(pos, ignoreHead=false, treatTailAsEmpty=false){
  // Checks if pos overlaps with any segment of snake.
  // If treatTailAsEmpty is true, ignore the last segment (tail) — used to allow moving into the tail's current cell when it will move away.
  for(let i=0;i<snake.length;i++){
    if(treatTailAsEmpty && i===snake.length-1) continue;
    if(isEqual(pos, snake[i])) return true;
  }
  return false;
}

function moveSnake(){
  if(!nextDirection) return null;
  direction = {...nextDirection};
  const head = snake[0];
  const newHead = wrapPosition({x: head.x + direction.x, y: head.y + direction.y});
  return newHead;
}

function handleFood(head){
  if(isEqual(head, food)){
    score++;
    scoreEl.textContent = `Score: ${score}`;
    // increase speed a little
    speed = Math.max(20, speed - 6);
    // generate new food (safe)
    food = randomFood();
    // restart interval with new speed
    if(gameInterval){
      clearInterval(gameInterval);
      gameInterval = setInterval(gameLoop, speed);
    }
    return true;
  }
  return false;
}

function clearBoard(){
  for(let y=0;y<GRID_SIZE;y++){
    for(let x=0;x<GRID_SIZE;x++){
      const c = cells[y][x];
      c.classList.remove('snake','food');
    }
  }
}

function drawFood(){
  if(!food) return;
  const c = cells[food.y][food.x];
  if(c) c.classList.add('food');
}

function drawSnake(){
  for(const seg of snake){
    const c = cells[seg.y][seg.x];
    if(c) c.classList.add('snake');
  }
}

function update(){
  if(!direction && !nextDirection) return; // not started
  const newHead = moveSnake();
  if(!newHead) return;

  const willEat = isEqual(newHead, food);

  // allow entering the current tail cell if not eating (tail will be removed)
  const collision = isCollision(newHead, false, !willEat);
  if(collision){
    // game over
    stopGame();
    alert('Game Over');
    return;
  }

  snake.unshift(newHead);
  if(!willEat){
    snake.pop();
  } else {
    handleFood(newHead);
  }
}

function draw(){
  clearBoard();
  drawFood();
  drawSnake();
}

function gameLoop(){
  if(!isRunning) return;
  update();
  draw();
}

function startGame(){
  clearInterval(gameInterval);
  initBoard();
  // initial snake heading right, length 3
  snake = [{x:2,y:0},{x:1,y:0},{x:0,y:0}];
  direction = {x:1,y:0};
  nextDirection = {...direction};
  score = 0;
  scoreEl.textContent = `Score: ${score}`;
  speed = 200;
  food = randomFood();
  isRunning = true;
  pauseBtn.disabled = false;
  pauseBtn.textContent = 'Pause';
  startBtn.textContent = 'Restart';
  gameInterval = setInterval(gameLoop, speed);
  draw();
}

function stopGame(){
  isRunning = false;
  clearInterval(gameInterval);
  gameInterval = null;
  pauseBtn.disabled = true;
  pauseBtn.textContent = 'Pause';
}

function togglePause(){
  if(!isRunning) return; // no-op when game hasn't started or already ended
  if(gameInterval){
    clearInterval(gameInterval);
    gameInterval = null;
    pauseBtn.textContent = 'Resume';
  } else {
    gameInterval = setInterval(gameLoop, speed);
    pauseBtn.textContent = 'Pause';
  }
}

function handleKey(e){
  const keyMap = {
    ArrowUp: {x:0,y:-1},
    ArrowDown: {x:0,y:1},
    ArrowLeft: {x:-1,y:0},
    ArrowRight: {x:1,y:0}
  };
  const nd = keyMap[e.code];
  if(!nd) return;
  // if direction not initialized, ignore until start pressed
  if(!direction && !isRunning) return;
  // prevent reversing onto itself
  if(direction && nd.x + direction.x === 0 && nd.y + direction.y === 0) return;
  nextDirection = nd;
}

// Event bindings
startBtn.addEventListener('click', () => {
  startGame();
});
pauseBtn.addEventListener('click', () => togglePause());
window.addEventListener('keydown', handleKey);

// init on load
initBoard();
