// COSMOS LAB 공통 CSV 문제 파서 & 로더 (questions.csv 관리)
(function (global) {
  // 로컬 file:// 환경에서 브라우저 CORS 제한 시 기본 표시용 CSV 백업 데이터
  const FALLBACK_CSV = `set_key,id,category,level,question,option1,option2,option3,option4,answer,explanation
home,h1,태양계,기초,"태양계에서 가장 많은 질량을 차지하며 강력한 자기장을 가진 행성은 무엇일까요?",토성,목성,화성,해왕성,2,"목성은 태양계 모든 행성의 질량을 합친 것의 약 2.5배에 달하는 가장 거대한 가스 행성입니다."
home,h2,블랙홀,중급,"블랙홀 주변에서 빛조차 탈출할 수 없게 되는 경계면을 무엇이라고 부를까요?",오르트 구름,사건의 지평선,로슈 한계,광구,2,"사건의 지평선(Event Horizon) 안쪽에서는 탈출 속도가 빛의 속도보다 커져 어떠한 정보도 빠져나올 수 없습니다."
home,h3,항성,중급,"태양과 같은 주계열성이 빛과 열 에너지를 만들어내는 주된 원리는 무엇일까요?",우라늄 핵분열,수소 핵융합,화학 연소,자기장 마찰,2,"주계열성 중심부에서는 초고온·초고압 상태에서 4개의 수소 원자핵이 헬륨 원자핵으로 융합하며 막대한 에너지를 방출합니다."
home,h4,우주 탐사,기초,"주로 적외선 영역으로 초기 우주와 외계 행성을 관측하는 최신 우주망원경은?",제임스 웹 우주망원경,갈릴레오 탐사선,아폴로 11호,스푸트니크 1호,1,"제임스 웹 우주망원경(JWST)은 적외선 관측을 통해 우주 먼지 너머의 초기 은하와 별 탄생 영역을 정밀하게 포착합니다."
home,h5,우주론,심화,"1광년(Light-year)은 어떤 물리량을 나타내는 단위일까요?",빛이 1초 동안 이동하는 시간,우주의 온도,빛이 진공에서 1년 동안 이동하는 거리,별의 밝기 등급,3,"광년은 시간 단위가 아니라 거리 단위이며, 1광년은 약 9조 4,600억 km에 해당합니다."
mercury,m1,수성,기초,"수성에서 낮과 밤의 온도 차가 약 600℃까지 극단적으로 벌어지는 가장 큰 이유는?",화산 활동이 매우 활발해서,열을 보존할 대기가 거의 없어서,위성이 태양 빛을 자주 가려서,표면이 모두 얼음으로 덮여 있어서,2,"수성은 중력이 약하고 태양풍의 영향이 커 대기가 거의 없기 때문에 낮에는 급격히 가열되고 밤에는 빠르게 식습니다."
mercury,m2,금성,기초,"태양계에서 두꺼운 이산화탄소 대기의 온실 효과로 표면 온도가 가장 높은 행성은?",수성,금성,화성,목성,2,"금성은 태양에 가장 가까운 수성보다 멀지만, 짙은 이산화탄소 대기의 강한 온실 효과 때문에 평균 표면 온도가 약 460℃에 이릅니다."
mercury,m3,태양계 구조,중급,"화성과 목성 궤도 사이에 수많은 암석 천체들이 모여 있는 영역은 무엇일까요?",카이퍼 벨트,오르트 구름,소행성대,로슈 한계,3,"소행성대(Asteroid Belt)는 화성과 목성 사이(약 2.2~3.2 AU)에 위치하며 지구형 행성과 목성형 행성의 경계를 이룹니다."
mercury,m4,토성,중급,"평균 밀도가 물(1 g/cm³)보다 낮아 태양계 행성 중 밀도가 가장 작은 행성은?",목성,토성,천왕성,해왕성,2,"토성은 대부분 가벼운 수소와 헬륨 가스로 이루어져 있어 평균 밀도가 약 0.69 g/cm³로 물보다 낮습니다."
mercury,m5,천왕성,심화,"자전축이 약 98° 기울어져 옆으로 누운 채 공전하는 독특한 행성은 무엇일까요?",금성,화성,천왕성,해왕성,3,"천왕성은 약 98° 기울어진 자전축 때문에 공전 궤도를 옆으로 누워 굴러가듯 자전합니다."
venus,v1,금성 대기,기초,"금성 대기의 약 96%를 차지하며 극심한 온실 효과를 일으키는 기체는 무엇일까요?",산소,이산화탄소,질소,수소,2,"금성의 두꺼운 대기는 대부분 이산화탄소(CO₂)로 이루어져 있어 열을 가두는 폭주 온실 효과를 일으킵니다."
venus,v2,금성 자전,중급,"금성의 자전 방향은 지구와 반대입니다. 금성 표면에서 본다면 태양은 어느 쪽에서 뜰까요?",동쪽에서 떠서 서쪽으로 진다,서쪽에서 떠서 동쪽으로 진다,북쪽에서 떠서 남쪽으로 진다,태양이 움직이지 않는다,2,"금성은 동쪽에서 서쪽으로 역방향(시계 방향) 자전을 하기 때문에 해가 서쪽에서 떠서 동쪽으로 집니다."
venus,v3,공전과 자전,중급,"금성의 자전 주기(약 243일)와 공전 주기(약 225일)의 관계로 옳은 것은?",자전 주기가 공전 주기보다 길다,자전 주기가 지구와 같은 24시간이다,공전 주기가 자전 주기보다 10배 길다,금성은 자전하지 않는다,1,"금성은 자전 속도가 매우 느려 한 번 자전하는 데 약 243일이 걸리며, 이는 공전 주기(약 225일)보다 깁니다."
venus,v4,금성 관측,기초,"금성이 밤하늘에서 달 다음으로 가장 밝은 천체('샛별')로 보이는 주된 이유는?",스스로 핵융합 빛을 내기 때문에,표면이 거대한 얼음 바다로 덮여 있어서,두꺼운 황산 구름층이 태양 빛을 강하게 반사하기 때문에,지구에서 가장 큰 고리를 가지고 있어서,3,"금성 상층부를 감싼 두꺼운 황산 구름층은 태양 빛의 약 70% 이상을 반사해 매우 밝게 빛납니다."
venus,v5,금성 환경,심화,"금성 표면의 대기압은 지구 해수면 대기압과 비교했을 때 어느 정도일까요?",지구의 약 1/100배,지구와 거의 같은 1배,지구의 약 10배,지구의 약 90배,4,"금성 표면 대기압은 지구의 약 90배(심해 약 900m 수압과 유사)에 달해 탐사선도 짧은 시간만 버틸 수 있습니다."`;

  function parseCSVRows(text) {
    const clean = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (inQuotes) {
        if (ch === '"') {
          if (clean[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          row.push(field);
          field = "";
        } else if (ch === "\n") {
          row.push(field);
          if (row.some((cell) => cell.trim() !== "")) rows.push(row);
          row = [];
          field = "";
        } else {
          field += ch;
        }
      }
    }

    if (field.length > 0 || row.length > 0) {
      row.push(field);
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
    }

    return rows;
  }

  function parseQuizCSV(csvText) {
    const rows = parseCSVRows(csvText);
    if (rows.length < 2) return {};

    const headers = rows[0].map((h) => h.trim());
    const idx = (name) => headers.indexOf(name);

    const grouped = {};
    for (let r = 1; r < rows.length; r++) {
      const cols = rows[r];
      const setKey = (cols[idx("set_key")] || "").trim();
      const question = (cols[idx("question")] || "").trim();
      if (!setKey || !question) continue;

      const options = [
        cols[idx("option1")] || "",
        cols[idx("option2")] || "",
        cols[idx("option3")] || "",
        cols[idx("option4")] || ""
      ]
        .map((s) => s.trim())
        .filter((s) => s !== "");

      const rawAnswer = parseInt((cols[idx("answer")] || "1").trim(), 10);
      const answerIndex = Number.isNaN(rawAnswer) ? 0 : Math.max(0, rawAnswer - 1);

      if (!grouped[setKey]) grouped[setKey] = [];
      grouped[setKey].push({
        id: (cols[idx("id")] || `${setKey}_${r}`).trim(),
        category: (cols[idx("category")] || "우주과학").trim(),
        level: (cols[idx("level")] || "기초").trim(),
        question,
        options,
        answer: answerIndex,
        explanation: (cols[idx("explanation")] || "").trim()
      });
    }

    return grouped;
  }

  async function loadQuizzes(csvPath = "questions.csv") {
    try {
      const res = await fetch(csvPath, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      return {
        source: "csv",
        data: parseQuizCSV(text)
      };
    } catch (_err) {
      return {
        source: "fallback",
        data: parseQuizCSV(FALLBACK_CSV)
      };
    }
  }

  function readQuizFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          resolve(parseQuizCSV(String(reader.result || "")));
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file, "UTF-8");
    });
  }

  global.QuizCSVLoader = {
    parseQuizCSV,
    loadQuizzes,
    readQuizFile
  };
})(window);
