import { useMemo, useState } from "react";

type CardStyleKey = "classic" | "midnight" | "pine" | "snow";

const cardStyles: Record<CardStyleKey, { label: string; emoji: string; message: string }> = {
  classic: { label: "经典红金", emoji: "🎅", message: "愿铃声与灯光，把温暖送到你的冬天。" },
  midnight: { label: "静谧蓝夜", emoji: "🌙", message: "愿平安夜的星光，照亮来年每一个期待。" },
  pine: { label: "松绿手作", emoji: "🌲", message: "愿这一年种下的努力，都在来年抽出新芽。" },
  snow: { label: "极简雪白", emoji: "❄️", message: "愿所有雪落无声的日子，都有人陪你围炉。" },
};

const snowflakes = Array.from({ length: 28 }, (_, index) => ({
  id: index,
  left: Math.round(((index * 37) % 100 + (index % 3) * 4) % 100),
  delay: ((index * 1.7) % 9).toFixed(2),
  duration: (7 + ((index * 13) % 8)).toFixed(2),
  size: 8 + ((index * 7) % 12),
}));

export default function ChristmasCard() {
  const [recipient, setRecipient] = useState("亲爱的朋友");
  const [sender, setSender] = useState("飞书 CodeM");
  const [greeting, setGreeting] = useState(cardStyles.classic.message);
  const [styleKey, setStyleKey] = useState<CardStyleKey>("classic");
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState(false);

  const style = cardStyles[styleKey];
  const fullGreeting = useMemo(
    () => `${recipient}：${greeting} —— ${sender}`,
    [recipient, greeting, sender],
  );

  const applyStyle = (key: CardStyleKey) => {
    setStyleKey(key);
    setGreeting(cardStyles[key].message);
  };

  const copyGreeting = async () => {
    try {
      await navigator.clipboard.writeText(fullGreeting);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className={`xcard-page style-${styleKey}`}>
      <header className="xcard-header">
        <a className="xcard-back" href="#top">← 返回首页</a>
        <h1>圣诞贺卡工坊</h1>
        <p>定制你的圣诞祝福，翻开贺卡，把心意寄给重要的人。</p>
      </header>

      <div className="xcard-layout">
        <section className="xcard-stage" aria-label="贺卡预览">
          <div className="xcard-snowfield" aria-hidden="true">
            {snowflakes.map((flake) => (
              <i
                key={flake.id}
                style={{
                  left: `${flake.left}%`,
                  width: `${flake.size}px`,
                  height: `${flake.size}px`,
                  animationDelay: `${flake.delay}s`,
                  animationDuration: `${flake.duration}s`,
                }}
              />
            ))}
          </div>
          <button
            type="button"
            className={`xcard-card ${opened ? "is-open" : ""}`}
            onClick={() => setOpened((value) => !value)}
            aria-pressed={opened}
            aria-label={opened ? "合上贺卡" : "翻开贺卡"}
          >
            <span className="xcard-cover">
              <b className="xcard-emoji">{style.emoji}</b>
              <strong>Merry Christmas</strong>
              <small>点我翻开贺卡</small>
            </span>
            <span className="xcard-inside">
              <b className="xcard-recipient">{recipient || "亲爱的朋友"}</b>
              <p className="xcard-message">{greeting || "圣诞快乐！"}</p>
              <small className="xcard-sender">—— {sender || "匿名好友"}</small>
            </span>
          </button>
          <p className="xcard-hint">{opened ? "再次点击合上贺卡" : "点击贺卡查看祝福"}</p>
        </section>

        <section className="xcard-panel" aria-label="贺卡定制">
          <div className="xcard-field">
            <label htmlFor="xcard-recipient">收件人</label>
            <input
              id="xcard-recipient"
              value={recipient}
              maxLength={20}
              placeholder="写给谁？"
              onChange={(event) => setRecipient(event.target.value)}
            />
          </div>
          <div className="xcard-field">
            <label htmlFor="xcard-sender">署名</label>
            <input
              id="xcard-sender"
              value={sender}
              maxLength={20}
              placeholder="来自谁？"
              onChange={(event) => setSender(event.target.value)}
            />
          </div>
          <div className="xcard-field">
            <label htmlFor="xcard-greeting">祝福语</label>
            <textarea
              id="xcard-greeting"
              value={greeting}
              rows={4}
              maxLength={120}
              placeholder="写下你的圣诞祝福…"
              onChange={(event) => setGreeting(event.target.value)}
            />
          </div>
          <div className="xcard-field">
            <span className="xcard-field-label">祝福风格</span>
            <div className="xcard-style-options" role="group" aria-label="祝福风格">
              {(Object.keys(cardStyles) as CardStyleKey[]).map((key) => (
                <button
                  type="button"
                  key={key}
                  className={styleKey === key ? "active" : ""}
                  aria-pressed={styleKey === key}
                  onClick={() => applyStyle(key)}
                >
                  <i>{cardStyles[key].emoji}</i>
                  {cardStyles[key].label}
                </button>
              ))}
            </div>
          </div>
          <div className="xcard-actions">
            <button type="button" className="xcard-primary" onClick={() => setOpened(true)}>
              翻开贺卡
            </button>
            <button type="button" className="xcard-copy" onClick={copyGreeting}>
              {copied ? "已复制 ✓" : "复制祝福语"}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
