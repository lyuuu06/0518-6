let video;
let detector;
let hands = [];
let gameState = "START"; // START, PLAY, RESULT
let userChoice = "";
let computerChoice = "";
let gameResult = "";
let win = 0, loss = 0, draw = 0;

// 顏色設定
const colors = {
  primary: "#e0aaff",
  secondary: "#ff99c8",
  bg: "#f8edeb",
  text: "#adb5bd"
};

async function setup() {
  createCanvas(640, 480);
  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();

  // 初始化手部偵測器
  const model = handPoseDetection.SupportedModels.MediaPipeHands;
  const detectorConfig = {
    runtime: 'mediapipe',
    solutionPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/hands',
    modelType: 'full'
  };
  detector = await handPoseDetection.createDetector(model, detectorConfig);
}

async function draw() {
  background(colors.bg);
  
  if (gameState === "START") {
    drawStartScreen();
  } else if (gameState === "PLAY") {
    await getHands();
    drawGameScreen();
  } else if (gameState === "RESULT") {
    drawResultScreen();
  }

  // 右上角浮水印
  fill(colors.text);
  textSize(24);
  textAlign(LEFT);
  text("414730605", 20, 40);
}

// 偵測手部
async function getHands() {
  if (detector) {
    hands = await detector.estimateHands(video, { flipHorizontal: true });
  }
}

function drawStartScreen() {
  textAlign(CENTER);
  fill(colors.secondary);
  textSize(50);
  text("AI 猜拳大對抗", width / 2, height / 2 - 40);
  
  drawButton("開始遊戲", width / 2, height / 2 + 60, () => {
    gameState = "PLAY";
  });
}

function drawGameScreen() {
  // 顯示攝影機畫面 (鏡像)
  push();
  translate(width, 0);
  scale(-1, 1);
  image(video, 0, 0, width, height);
  pop();

  if (hands.length > 0) {
    drawKeypoints(hands[0].keypoints);
    userChoice = checkGesture(hands[0].keypoints);
    
    fill(255);
    rect(10, height - 60, 200, 40, 10);
    fill(0);
    textAlign(CENTER);
    textSize(20);
    text("目前手勢: " + (userChoice || "偵測中..."), 110, height - 33);
  }

  drawButton("出拳！", width / 2, height - 100, () => {
    if (userChoice) playRound();
  });
}

function drawResultScreen() {
  textAlign(CENTER);
  textSize(40);
  fill(colors.secondary);
  text(`結果：${gameResult}`, width / 2, 100);
  
  textSize(25);
  fill(0);
  text(`你出了: ${userChoice}  vs  電腦出了: ${computerChoice}`, width / 2, 160);
  
  // 統計數據
  fill(colors.text);
  text(`勝: ${win} | 敗: ${loss} | 平: ${draw}`, width / 2, 220);

  drawButton("再玩一次", width / 2, height / 2 + 50, () => {
    gameState = "PLAY";
  });
  
  drawButton("結束遊戲", width / 2, height / 2 + 120, () => {
    gameState = "START";
  });
}

// 核心邏輯：判斷剪刀石頭布
function checkGesture(keypoints) {
  // 取得手指末端與關節點的 Y 座標 (在畫面上 Y 越小代表越高)
  const tips = [8, 12, 16, 20]; // 食指、中指、無名指、小指尖
  const joints = [6, 10, 14, 18];
  
  let openFingers = 0;
  for (let i = 0; i < 4; i++) {
    if (keypoints[tips[i]].y < keypoints[joints[i]].y) {
      openFingers++;
    }
  }

  // 拇指判斷 (x座標判斷)
  const thumbTip = keypoints[4];
  const thumbJoint = keypoints[2];
  let thumbOpen = Math.abs(thumbTip.x - keypoints[0].x) > Math.abs(thumbJoint.x - keypoints[0].x);

  if (openFingers === 0 && !thumbOpen) return "石頭";
  if (openFingers === 4 && thumbOpen) return "布";
  if (openFingers === 2 && keypoints[8].y < keypoints[6].y && keypoints[12].y < keypoints[10].y) return "剪刀";
  return "";
}

function playRound() {
  const options = ["剪刀", "石頭", "布"];
  computerChoice = random(options);
  
  if (userChoice === computerChoice) {
    gameResult = "平手";
    draw++;
  } else if (
    (userChoice === "剪刀" && computerChoice === "布") ||
    (userChoice === "石頭" && computerChoice === "剪刀") ||
    (userChoice === "布" && computerChoice === "石頭")
  ) {
    gameResult = "你贏了！";
    win++;
  } else {
    gameResult = "你輸了...";
    loss++;
  }
  gameState = "RESULT";
}

// 繪製手部骨架
function drawKeypoints(keypoints) {
  fill(0, 255, 0);
  noStroke();
  for (let i = 0; i < keypoints.length; i++) {
    const { x, y } = keypoints[i];
    circle(x, y, 10);
  }
}

// 通用按鈕組件
function drawButton(label, x, y, callback) {
  const w = 160;
  const h = 50;
  push();
  rectMode(CENTER);
  if (mouseX > x - w/2 && mouseX < x + w/2 && mouseY > y - h/2 && mouseY < y + h/2) {
    fill(colors.primary);
    cursor(HAND);
    if (mouseIsPressed) {
      callback();
      mouseIsPressed = false; 
    }
  } else {
    fill(colors.secondary);
  }
  noStroke();
  rect(x, y, w, h, 15);
  fill(255);
  textSize(20);
  textAlign(CENTER, CENTER);
  text(label, x, y);
  pop();
}