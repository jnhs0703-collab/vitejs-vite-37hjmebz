import { useState, useEffect, useCallback } from "react";
import { initializeApp } from "firebase/app";
import {
  getFirestore, collection, addDoc, onSnapshot,
  doc, updateDoc, query, orderBy, serverTimestamp
} from "firebase/firestore";
const firebaseConfig = {
  apiKey: "AIzaSyAE90G2BeccT5I98UNDviMiiOh3PDo8VMI",
  authDomain: "school-praise.firebaseapp.com",
  databaseURL: "https://school-praise-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "school-praise",
  storageBucket: "school-praise.firebasestorage.app",
  messagingSenderId: "420502055578",
  appId: "1:420502055578:web:7bf933dfe14d4034ea4d23"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const ADMIN_PASSWORD = "admin1234";
const MAX_TEMP = 200;

const GRADES = [
  { grade: 1, classes: [1, 2, 3, 4, 5] },
  { grade: 2, classes: [1, 2, 3, 4, 5, 6] },
  { grade: 3, classes: [1, 2, 3, 4, 5, 6, 7] },
];

const PRAISE_REASONS = [
  { id: "help", emoji: "🤝", label: "배려와 도움", desc: "힘들 때 도와주거나 나를 챙겨주었어요" },
  { id: "energy", emoji: "☀️", label: "밝은 에너지", desc: "항상 웃는 얼굴로 인사를 잘하거나 주변을 즐겁게 해줘요" },
  { id: "study", emoji: "📚", label: "수업/학교 생활", desc: "수업 시간에 열심히 참여하거나 학급 일을 주도적으로 해요" },
  { id: "listen", emoji: "👂", label: "경청과 공감", desc: "내 이야기를 잘 들어주고 위로해 주었어요" },
  { id: "other", emoji: "✨", label: "기타", desc: "나만 아는 이 친구의 숨겨진 장점이 있어요" },
];

function getTodaySubmitKey(grade, cls, name) {
  const today = new Date().toISOString().split("T")[0];
  return `submit_${today}_${grade}_${cls}_${name}`;
}

function Thermometer({ value, max, label }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  const height = 120;
  const filled = Math.round((pct / 100) * height);
  const tempColor =
    pct >= 80 ? "#D85A30" : pct >= 50 ? "#EF9F27" : pct >= 20 ? "#1D9E75" : "#378ADD";

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <span style={{ fontSize: 12, color: "var(--color-text-secondary)", fontWeight: 500 }}>{label}</span>
      <div style={{ position: "relative", width: 28, height: height + 24 }}>
        <svg width="28" height={height + 24} viewBox={`0 0 28 ${height + 24}`} aria-hidden="true">
          <rect x="8" y="0" width="12" height={height} rx="6" fill="var(--color-background-secondary)" stroke="var(--color-border-tertiary)" strokeWidth="1" />
          <rect x="8" y={height - filled} width="12" height={filled} rx="6" fill={tempColor} />
          <circle cx="14" cy={height + 10} r="10" fill={tempColor} />
          <circle cx="14" cy={height + 10} r="6" fill={pct > 0 ? tempColor : "var(--color-background-secondary)"} stroke={tempColor} strokeWidth="1.5" />
        </svg>
      </div>
      <span style={{ fontSize: 13, fontWeight: 500, color: tempColor }}>{value}°</span>
      <span style={{ fontSize: 11, color: "var(--color-text-tertiary)" }}>{pct}%</span>
    </div>
  );
}

function SubmitForm({ onSubmit }) {
  const [grade, setGrade] = useState("");
  const [cls, setCls] = useState("");
  const [myName, setMyName] = useState("");
  const [targetName, setTargetName] = useState("");
  const [reasons, setReasons] = useState([]);
  const [story, setStory] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const gradeObj = GRADES.find((g) => g.grade === Number(grade));

  function toggleReason(id) {
    setReasons((prev) => prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]);
  }

  async function handleSubmit() {
    setError("");
    if (!grade || !cls || !myName.trim() || !targetName.trim() || reasons.length === 0 || !story.trim()) {
      setError("모든 항목을 빠짐없이 작성해주세요."); return;
    }
    if (story.trim().length < 10) {
      setError("구체적인 칭찬 내용을 10자 이상 작성해주세요."); return;
    }
    const key = getTodaySubmitKey(grade, cls, myName.trim());
    if (localStorage.getItem(key)) {
      setError("오늘은 이미 칭찬 카드를 제출했어요. 내일 다시 참여해주세요!"); return;
    }
    setLoading(true);
    try {
      await onSubmit({
        grade: Number(grade), cls: Number(cls),
        myName: myName.trim(), targetName: targetName.trim(),
        reasons, story: story.trim(), deleted: false,
        createdAt: serverTimestamp(),
      });
      localStorage.setItem(key, "1");
      setSuccess(true);
    } catch (e) {
      setError("제출 중 오류가 발생했어요. 다시 시도해주세요.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div style={{ textAlign: "center", padding: "3rem 1rem" }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🎉</div>
        <p style={{ fontSize: 18, fontWeight: 500, marginBottom: 8 }}>칭찬 카드를 제출했어요!</p>
        <p style={{ color: "var(--color-text-secondary)", fontSize: 14 }}>따뜻한 마음이 친구에게 전달될 거예요.</p>
        <button style={{ marginTop: 24 }} onClick={() => {
          setGrade(""); setCls(""); setMyName(""); setTargetName("");
          setReasons([]); setStory(""); setSuccess(false);
        }}>또 다른 칭찬 카드 쓰기</button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 560, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>
      {error && (
        <div style={{ background: "var(--color-background-danger)", color: "var(--color-text-danger)", borderRadius: "var(--border-radius-md)", padding: "10px 14px", fontSize: 13 }}>
          {error}
        </div>
      )}

      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "1rem 1.25rem" }}>
        <p style={{ fontSize: 13, fontWeight: 500, marginBottom: 10 }}>몇 반입니까? <span style={{ color: "var(--color-text-danger)" }}>*</span></p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
          {GRADES.map((g) => (
            <button key={g.grade} onClick={() => { setGrade(String(g.grade)); setCls(""); }}
              style={{ padding: "6px 14px", fontSize: 13, borderRadius: "var(--border-radius-md)",
                background: grade === String(g.grade) ? "#3C3489" : "transparent",
                color: grade === String(g.grade) ? "#fff" : "var(--color-text-primary)",
                border: grade === String(g.grade) ? "none" : "0.5px solid var(--color-border-secondary)" }}>
              {g.grade}학년
            </button>
          ))}
        </div>
        {gradeObj && (
          <>
            <p style={{ fontSize: 13, fontWeight: 500, marginBottom: 10 }}>반 선택 <span style={{ color: "var(--color-text-danger)" }}>*</span></p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {gradeObj.classes.map((c) => (
                <button key={c} onClick={() => setCls(String(c))}
                  style={{ padding: "6px 14px", fontSize: 13, borderRadius: "var(--border-radius-md)",
                    background: cls === String(c) ? "#3C3489" : "transparent",
                    color: cls === String(c) ? "#fff" : "var(--color-text-primary)",
                    border: cls === String(c) ? "none" : "0.5px solid var(--color-border-secondary)" }}>
                  {c}반
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "1rem 1.25rem" }}>
        <label style={{ fontSize: 13, fontWeight: 500 }}>본인 이름 <span style={{ color: "var(--color-text-danger)" }}>*</span></label>
        <p style={{ fontSize: 12, color: "var(--color-text-secondary)", margin: "4px 0 8px" }}>'학번이름'으로 작성해주세요. (띄어쓰기X) ex. 1207김해성</p>
        <input type="text" placeholder="학번이름 입력" value={myName}
          onChange={(e) => setMyName(e.target.value)} style={{ width: "100%", boxSizing: "border-box" }} />
      </div>

      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "1rem 1.25rem" }}>
        <label style={{ fontSize: 13, fontWeight: 500 }}>칭찬하고 싶은 친구의 이름 <span style={{ color: "var(--color-text-danger)" }}>*</span></label>
        <p style={{ fontSize: 12, color: "var(--color-text-warning)", margin: "4px 0 8px" }}>⚠️ 칭찬 대상은 같은 학급 친구에 한함.</p>
        <input type="text" placeholder="친구 이름 입력" value={targetName}
          onChange={(e) => setTargetName(e.target.value)} style={{ width: "100%", boxSizing: "border-box" }} />
      </div>

      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "1rem 1.25rem" }}>
        <p style={{ fontSize: 13, fontWeight: 500, marginBottom: 12 }}>
          이 친구를 칭찬하고 싶은 핵심 이유는 무엇인가요? (복수 응답 가능) <span style={{ color: "var(--color-text-danger)" }}>*</span>
        </p>
        {PRAISE_REASONS.map((r) => (
          <label key={r.id} style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 12, cursor: "pointer" }}>
            <input type="checkbox" checked={reasons.includes(r.id)} onChange={() => toggleReason(r.id)} style={{ marginTop: 2, flexShrink: 0 }} />
            <span style={{ fontSize: 13 }}>
              <span style={{ marginRight: 4 }}>{r.emoji}</span>
              <strong style={{ fontWeight: 500 }}>{r.label}</strong>
              <span style={{ color: "var(--color-text-secondary)" }}> : {r.desc}</span>
            </span>
          </label>
        ))}
      </div>

      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "1rem 1.25rem" }}>
        <label style={{ fontSize: 13, fontWeight: 500 }}>칭찬하고 싶은 구체적인 '행동'이나 '일화'를 들려주세요. <span style={{ color: "var(--color-text-danger)" }}>*</span></label>
        <p style={{ fontSize: 12, color: "var(--color-text-secondary)", margin: "6px 0 4px" }}>
          "착해요", "친절해요" 라는 말보다 <strong>언제, 어디서, 어떤 일이 있었는지</strong> 자세히 적어주면 칭찬 카드가 훨씬 감동적으로 변해요!
        </p>
        <p style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 4 }}>ex. 지난주 체육 시간 끝나고 제가 깜빡하고 두고 온 체육복을 챙겨다 주어서 정말 고마웠어요.</p>
        <p style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 8 }}>ex. 아침 등교 길에 마주칠 때마다 항상 먼저 밝게 "안녕!"하고 인사해 줘서 하루를 기분 좋게 시작할 수 있어요.</p>
        <div style={{ background: "var(--color-background-danger)", color: "var(--color-text-danger)", borderRadius: "var(--border-radius-md)", padding: "8px 10px", fontSize: 12, marginBottom: 10 }}>
          ⚠️ 구체적으로 작성하지 않았거나 장난/비방 내용이 담긴 칭찬 카드는 응답에서 삭제 및 집계에서 제외됩니다.
        </div>
        <textarea rows={4} placeholder="구체적인 일화나 행동을 작성해주세요." value={story}
          onChange={(e) => setStory(e.target.value)} style={{ width: "100%", boxSizing: "border-box", resize: "vertical" }} />
      </div>

      <button onClick={handleSubmit} disabled={loading}
        style={{ padding: "12px", fontSize: 15, fontWeight: 500, background: loading ? "#888" : "#3C3489",
          color: "#fff", border: "none", borderRadius: "var(--border-radius-lg)", cursor: loading ? "not-allowed" : "pointer" }}>
        {loading ? "제출 중..." : "칭찬 카드 제출하기 💌"}
      </button>
    </div>
  );
}

function Thermometers({ cards }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {GRADES.map(({ grade, classes }) => {
        const gradeCards = cards.filter((c) => c.grade === grade && !c.deleted);
        return (
          <div key={grade} style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "1.25rem" }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 16 }}>
              <span style={{ fontSize: 16, fontWeight: 500 }}>{grade}학년</span>
              <span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>총 {gradeCards.length}장</span>
            </div>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              {classes.map((cls) => {
                const count = gradeCards.filter((c) => c.cls === cls).length;
                return <Thermometer key={cls} label={`${grade}-${cls}반`} value={count} max={MAX_TEMP} />;
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function AdminPanel({ cards, onDelete, onRestore }) {
  const [search, setSearch] = useState("");
  const [filterGrade, setFilterGrade] = useState("all");
  const [filterCls, setFilterCls] = useState("all");
  const [showDeleted, setShowDeleted] = useState(false);

  const gradeObj = GRADES.find((g) => g.grade === Number(filterGrade));

  const filtered = cards.filter((c) => {
    if (!showDeleted && c.deleted) return false;
    if (showDeleted && !c.deleted) return false;
    if (filterGrade !== "all" && c.grade !== Number(filterGrade)) return false;
    if (filterCls !== "all" && c.cls !== Number(filterCls)) return false;
    if (search) {
      const q = search.toLowerCase();
      return c.myName?.toLowerCase().includes(q) || c.targetName?.toLowerCase().includes(q) || c.story?.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16, alignItems: "center" }}>
        <input type="text" placeholder="이름/내용 검색" value={search}
          onChange={(e) => setSearch(e.target.value)} style={{ minWidth: 180 }} />
        <select value={filterGrade} onChange={(e) => { setFilterGrade(e.target.value); setFilterCls("all"); }}>
          <option value="all">전체 학년</option>
          {GRADES.map((g) => <option key={g.grade} value={g.grade}>{g.grade}학년</option>)}
        </select>
        {gradeObj && (
          <select value={filterCls} onChange={(e) => setFilterCls(e.target.value)}>
            <option value="all">전체 반</option>
            {gradeObj.classes.map((c) => <option key={c} value={c}>{c}반</option>)}
          </select>
        )}
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
          <input type="checkbox" checked={showDeleted} onChange={(e) => setShowDeleted(e.target.checked)} />
          삭제된 카드 보기
        </label>
        <span style={{ fontSize: 13, color: "var(--color-text-secondary)", marginLeft: "auto" }}>{filtered.length}건</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {filtered.length === 0 && (
          <p style={{ color: "var(--color-text-secondary)", fontSize: 14, textAlign: "center", padding: "2rem 0" }}>해당하는 카드가 없어요.</p>
        )}
        {filtered.map((card) => {
          const reasonLabels = (card.reasons || []).map((r) => PRAISE_REASONS.find((p) => p.id === r)?.label).filter(Boolean).join(", ");
          const createdAt = card.createdAt?.toDate ? card.createdAt.toDate().toLocaleString("ko-KR") : "날짜 없음";
          return (
            <div key={card.id} style={{
              background: card.deleted ? "var(--color-background-danger)" : "var(--color-background-primary)",
              border: `0.5px solid ${card.deleted ? "var(--color-border-danger)" : "var(--color-border-tertiary)"}`,
              borderRadius: "var(--border-radius-lg)", padding: "1rem 1.25rem",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 4 }}>
                    <span style={{ fontSize: 12, background: "var(--color-background-secondary)", padding: "2px 8px", borderRadius: 20, color: "var(--color-text-secondary)" }}>
                      {card.grade}-{card.cls}반
                    </span>
                    <span style={{ fontSize: 13, fontWeight: 500 }}>{card.myName}</span>
                    <span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>→</span>
                    <span style={{ fontSize: 13, fontWeight: 500, color: "#3C3489" }}>{card.targetName}</span>
                    {card.deleted && <span style={{ fontSize: 11, color: "var(--color-text-danger)", fontWeight: 500 }}>삭제됨</span>}
                  </div>
                  <p style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 4 }}>{reasonLabels}</p>
                  <p style={{ fontSize: 13, margin: 0 }}>{card.story}</p>
                  <p style={{ fontSize: 11, color: "var(--color-text-tertiary)", marginTop: 4 }}>{createdAt}</p>
                </div>
                {!card.deleted ? (
                  <button onClick={() => onDelete(card.id)}
                    style={{ padding: "5px 12px", fontSize: 12, color: "var(--color-text-danger)", border: "0.5px solid var(--color-border-danger)", borderRadius: "var(--border-radius-md)", background: "transparent", cursor: "pointer", flexShrink: 0 }}>
                    삭제
                  </button>
                ) : (
                  <button onClick={() => onRestore(card.id)}
                    style={{ padding: "5px 12px", fontSize: 12, border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", background: "transparent", cursor: "pointer", flexShrink: 0 }}>
                    복원
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function App() {
  const [cards, setCards] = useState([]);
  const [tab, setTab] = useState("submit");
  const [adminMode, setAdminMode] = useState(false);
  const [pwInput, setPwInput] = useState("");
  const [pwError, setPwError] = useState(false);
  const [dbStatus, setDbStatus] = useState("connecting");

  useEffect(() => {
    const q = query(collection(db, "praise_cards"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q,
      (snapshot) => {
        const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        setCards(data);
        setDbStatus("connected");
      },
      () => setDbStatus("error")
    );
    return () => unsub();
  }, []);

  const handleSubmit = useCallback(async (cardData) => {
    await addDoc(collection(db, "praise_cards"), cardData);
  }, []);

  const handleDelete = useCallback(async (id) => {
    await updateDoc(doc(db, "praise_cards", id), { deleted: true });
  }, []);

  const handleRestore = useCallback(async (id) => {
    await updateDoc(doc(db, "praise_cards", id), { deleted: false });
  }, []);

  const totalActive = cards.filter((c) => !c.deleted).length;

  const tabs = [
    { id: "submit", label: "칭찬 카드 쓰기" },
    { id: "thermo", label: "칭찬 온도계" },
    { id: "admin", label: "관리자" },
  ];

  return (
    <div style={{ padding: "1rem 0", fontFamily: "var(--font-sans)" }}>
      <h2 className="sr-only">중앙 칭찬 온도계 — 학교 칭찬 릴레이 행사 앱</h2>

      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <div style={{ fontSize: 32 }}>🌡️</div>
        <h1 style={{ fontSize: 22, fontWeight: 500, margin: "4px 0 2px" }}>중앙 칭찬 온도계</h1>
        <p style={{ fontSize: 13, color: "var(--color-text-secondary)", margin: "0 0 6px" }}>
          전교생 칭찬 릴레이 — 총 <strong>{totalActive}</strong>장의 칭찬 카드가 모였어요!
        </p>
        <span style={{
          fontSize: 11, padding: "2px 10px", borderRadius: 20,
          background: dbStatus === "connected" ? "var(--color-background-success)" : dbStatus === "error" ? "var(--color-background-danger)" : "var(--color-background-secondary)",
          color: dbStatus === "connected" ? "var(--color-text-success)" : dbStatus === "error" ? "var(--color-text-danger)" : "var(--color-text-secondary)",
        }}>
          {dbStatus === "connected" ? "● 실시간 연결됨" : dbStatus === "error" ? "● 연결 오류" : "● 연결 중..."}
        </span>
      </div>

      <div style={{ display: "flex", gap: 0, borderBottom: "0.5px solid var(--color-border-tertiary)", marginBottom: 24 }}>
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            style={{ flex: 1, padding: "10px 0", fontSize: 14, fontWeight: tab === t.id ? 500 : 400,
              background: "transparent", border: "none", borderBottom: tab === t.id ? "2px solid #3C3489" : "2px solid transparent",
              color: tab === t.id ? "#3C3489" : "var(--color-text-secondary)", cursor: "pointer" }}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "submit" && <SubmitForm onSubmit={handleSubmit} />}
      {tab === "thermo" && <Thermometers cards={cards} />}

      {tab === "admin" && !adminMode && (
        <div style={{ maxWidth: 320, margin: "2rem auto", textAlign: "center" }}>
          <p style={{ fontSize: 14, marginBottom: 12 }}>관리자 비밀번호를 입력해주세요.</p>
          <input type="password" placeholder="비밀번호" value={pwInput}
            onChange={(e) => setPwInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { pwInput === ADMIN_PASSWORD ? (setAdminMode(true), setPwError(false)) : setPwError(true); } }}
            style={{ width: "100%", boxSizing: "border-box", marginBottom: 8 }} />
          {pwError && <p style={{ fontSize: 12, color: "var(--color-text-danger)", margin: "0 0 8px" }}>비밀번호가 올바르지 않아요.</p>}
          <button style={{ width: "100%", padding: "10px", background: "#3C3489", color: "#fff", border: "none", borderRadius: "var(--border-radius-md)", cursor: "pointer", fontWeight: 500 }}
            onClick={() => { pwInput === ADMIN_PASSWORD ? (setAdminMode(true), setPwError(false)) : setPwError(true); }}>
            확인
          </button>
        </div>
      )}

      {tab === "admin" && adminMode && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <span style={{ fontSize: 14, fontWeight: 500 }}>칭찬 카드 관리</span>
            <button onClick={() => { setAdminMode(false); setPwInput(""); }} style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>로그아웃</button>
          </div>
          <AdminPanel cards={cards} onDelete={handleDelete} onRestore={handleRestore} />
        </div>
      )}
    </div>
  );
}
