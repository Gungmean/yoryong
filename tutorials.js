"use strict";

const tutorials = {
  start: {
    title: "교실 찾아가기",
    steps: [
      ["← →", "머리 위 화살표를 따라 중앙 현관까지 이동하세요."],
      ["↑", "현관으로 들어가고, 계단에서 한 층 올라가세요."],
      ["↑", "퀘스트가 가리키는 교실 문 앞에서 들어가세요."],
    ],
  },
  classroom: {
    title: "교실 실험과 퀴즈",
    steps: [
      ["↑", "화살표를 따라 장치 앞에서 실험을 진행하세요."],
      ["↑", "실험을 마치면 학자에게 말을 거세요."],
      ["1 · 2 · 3", "관찰 결과를 확인하고 답을 고르세요.", "선택지"],
    ],
  },
  boss: {
    title: "보호막 깨기",
    steps: [
      ["A · Q W E R", "기본 공격과 장착한 스킬로 보스의 체력을 눈금까지 깎으세요.", "공격 · 스킬"],
      ["1 · 2 · 3", "시간 안에 보호막 문제의 답을 고르세요.", "선택지"],
      ["F", "정답을 맞힌 뒤 학자 필살기로 보호막을 깨세요.", "필살기 버튼"],
    ],
  },
};

function showTutorial(id, intro = "") {
  const guide = tutorials[id];
  const source = "assets/tutorials/" + id;
  const poster = source + ".webp?v=curriculum-2022";
  const steps = guide.steps.map(([key, action, touchKey]) =>
    `<li><kbd>${coarseInput.matches && touchKey ? touchKey : key}</kbd><span>${action}</span></li>`).join("");
  show("tutorial", guide.title, `<div class="tutorial-guide">
    <div class="tutorial-demo">
      <img id="tutorial-image" src="${poster}" width="576" height="324" style="background-image:url('${poster}')" alt="">
      <div class="tutorial-playback"><button id="tutorial-play" type="button">GIF 재생</button></div>
    </div>
    <div class="tutorial-instructions">
      ${intro ? `<p class="tutorial-intro">${intro}</p>` : ""}
      <ol class="tutorial-steps">${steps}</ol>
      <button class="confirm" id="tutorial-continue" type="button">${id === "boss" && intro ? "전투 시작" : "계속하기"}</button>
    </div>
  </div>`);
  const image = $("tutorial-image"), play = $("tutorial-play"), next = $("tutorial-continue");
  function setPlaying(playing) {
    image.src = playing ? source + ".gif?v=curriculum-2022" : poster;
    play.textContent = playing ? "움직임 멈추기" : "GIF 재생";
    play.dataset.playing = String(playing);
  }
  image.onerror = () => {
    if (play.dataset.playing === "true") {
      setPlaying(false);
      play.disabled = true;
    } else {
      image.closest(".tutorial-demo").hidden = true;
    }
    if (document.activeElement === play) next.focus();
  };
  play.onclick = () => setPlaying(play.dataset.playing !== "true");
  next.onclick = dismissPanel;
  next.focus({ preventScroll: true });
  setPlaying(!reducedMotion.matches && !(id === "boss" && reducedCombat));
}

function showFirstTutorial(id, intro) {
  if (progress.tutorialsSeen.includes(id)) return false;
  showTutorial(id, intro);
  panelBack = () => {
    progress.tutorialsSeen.push(id);
    closePanel();
    save();
  };
  return true;
}

function showFirstBossTutorial(kind) {
  return showFirstTutorial("boss", subjects[kind].intro + " 보호막 " + bossStudies[kind].length + "겹.");
}
