import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";

const templates = [
  { key: "classic", label: "经典祝福", text: "愿你的圣诞夜被暖光与笑声填满，新的一年平安顺遂。" },
  { key: "family", label: "阖家温馨", text: "壁炉正暖，饼干正香，愿全家人围坐的此刻久一点、再久一点。" },
  { key: "friend", label: "好友相聚", text: "雪落无声，思念有声。Merry Christmas，我的朋友，来年见！" },
  { key: "work", label: "并肩同行", text: "这一年辛苦了，感谢每一次并肩。圣诞快乐，我们明年继续闪闪发光。" },
];

const snowflakes = Array.from({ length: 36 }, (_, index) => ({
  id: index,
  left: Math.round(Math.random() * 100),
  size: 6 + Math.round(Math.random() * 10),
  duration: 6 + Math.random() * 8,
  delay: -Math.random() * 10,
  drift: Math.round(Math.random() * 40 - 20),
}));

export default function ChristmasCard() {
  const [recipient, setRecipient] = useState("亲爱的朋友");
  const [sender, setSender] = useState("飞书 CodeM");
  const [templateKey, setTemplateKey] = useState(templates[0].key);
  const [blessing, setBlessing] = useState(templates[0].text);
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState(false);

  const template = useMemo(() => templates.find((item) => item.key === templateKey) ?? templates[0], [templateKey]);

  useEffect(() => {
    document.title = "圣诞贺卡｜Merry Christmas";
    return () => {
      document.title = "CodeM Launch 2026｜飞书原生的 AI 研发智能体";
    };
  }, []);

  const chooseTemplate = (key: string) => {
    setTemplateKey(key);
    const next = templates.find((item) => item.key === key);
    if (next) setBlessing(next.text);
  };

  const copyBlessing = async () => {
    const text = `To ${recipient}：${blessing} —— From ${sender}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setOpened(true);
  };

  return (
    <main className="xmas-site">
      <div className="xmas-snow" aria-hidden="true">
        {snowflakes.map((flake) => (
          <span
            key={flake.id}
            style={
              {
                left: `${flake.left}%`,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                animationDuration: `${flake.duration}s`,
                animationDelay: `${flake.delay}s`,
                "--drift": `${flake.drift}px`,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <header className="xmas-header">
        <span className="xmas-badge">MERRY CHRISTMAS · 2026</span>
        <a className="xmas-back" href="./">← 返回首页</a>
      </header>

      <section className="xmas-stage">
        <div className={`xmas-card ${opened ? "is-open" : ""}`}>
          <button type="button" className="xmas-card-cover" onClick={() => setOpened(true)} aria-label="打开圣诞贺卡">
            <div className="xmas-tree" aria-hidden="true">
              <i /><i /><i /><i /><b>✦</b>
            </div>
            <p>点我打开贺卡</p>
          </button>
          <div className="xmas-card-inner" aria-live="polite">
            <span className="xmas-eyebrow">SEASON'S GREETINGS</span>
            <h1>Dear {recipient || "朋友"}：</h1>
            <p className="xmas-blessing">{blessing}</p>
            <footer>
              <b>—— {sender || "匿名好友"}</b>
              <span>🎄 Dec 25, 2026</span>
            </footer>
          </div>
        </div>

        <form className="xmas-form" onSubmit={handleSubmit}>
          <h2>定制你的圣诞贺卡</h2>
          <label>
            <span>送给谁</span>
            <input value={recipient} maxLength={12} onChange={(event) => setRecipient(event.target.value)} placeholder="收件人昵称" />
          </label>
          <label>
            <span>来自谁</span>
            <input value={sender} maxLength={12} onChange={(event) => setSender(event.target.value)} placeholder="你的署名" />
          </label>
          <fieldset>
            <legend>选择祝福风格</legend>
            <div className="xmas-templates" role="radiogroup" aria-label="祝福风格">
              {templates.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="radio"
                  aria-checked={templateKey === item.key}
                  className={templateKey === item.key ? "active" : ""}
                  onClick={() => chooseTemplate(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </fieldset>
          <label>
            <span>祝福语</span>
            <textarea rows={3} value={blessing} maxLength={80} onChange={(event) => setBlessing(event.target.value)} placeholder="写下你的圣诞祝福" />
          </label>
          <div className="xmas-actions">
            <button type="submit" className="primary">🎁 生成贺卡</button>
            <button type="button" onClick={copyBlessing}>{copied ? "已复制 ✓" : "复制祝福语"}</button>
          </div>
        </form>
      </section>
    </main>
  );
}
