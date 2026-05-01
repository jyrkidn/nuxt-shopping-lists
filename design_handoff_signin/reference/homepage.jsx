// Three sign-in directions, all matching the Lists prototype's visual language.
// Each one is a complete sign-in surface — wordmark + one-liner + form.

const DIRECTIONS = [
  { id: 'a', label: 'A — Centered card' },
  { id: 'b', label: 'B — Index leader (TOC vibe)' },
  { id: 'c', label: 'C — Flat-on-canvas (no card)' },
];

// ── Shared building blocks ────────────────────────────────────────────────────

function FieldLabel({ children }) {
  return (
    <span style={{
      fontFamily: 'var(--font-mono)',
      fontSize: 11,
      letterSpacing: '0.04em',
      textTransform: 'uppercase',
      color: 'var(--ink-faint)',
    }}>
      {children}
    </span>
  );
}

function TextField({ label, type = 'text', placeholder, autoComplete }) {
  const id = React.useId();
  return (
    <label htmlFor={id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <FieldLabel>{label}</FieldLabel>
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        style={{
          appearance: 'none',
          border: 0,
          borderBottom: '1px solid var(--line-strong)',
          background: 'transparent',
          padding: '8px 0',
          fontFamily: 'inherit',
          fontSize: 16,
          color: 'var(--ink)',
          outline: 'none',
        }}
        onFocus={(e) => e.currentTarget.style.borderBottomColor = 'var(--accent)'}
        onBlur={(e) => e.currentTarget.style.borderBottomColor = 'var(--line-strong)'}
      />
    </label>
  );
}

function PrimaryButton({ children, full }) {
  return (
    <button
      type="submit"
      style={{
        appearance: 'none',
        border: 0,
        cursor: 'default',
        width: full ? '100%' : 'auto',
        padding: '12px 20px',
        borderRadius: 12,
        background: 'var(--ink)',
        color: 'var(--bg)',
        fontFamily: 'inherit',
        fontSize: 15,
        fontWeight: 500,
        letterSpacing: '-0.005em',
        boxShadow: '0 6px 18px rgba(0,0,0,0.10), 0 1px 2px rgba(0,0,0,0.06)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
      }}
    >
      {children}
    </button>
  );
}

// ── A. Centered card ─────────────────────────────────────────────────────────

function VariantCard() {
  return (
    <div className="app" data-theme="warm" data-font="geist" style={{
      width: '100%', height: '100%',
      background: 'var(--bg)', color: 'var(--ink)',
      fontFamily: 'var(--font-display)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24,
    }}>
      <div style={{
        width: '100%', maxWidth: 360,
        background: 'var(--surface)',
        borderRadius: 18,
        padding: '28px 28px 24px',
        boxShadow: 'var(--shadow-md)',
        display: 'flex', flexDirection: 'column', gap: 22,
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <h1 style={{
            margin: 0, fontFamily: 'var(--font-display)',
            fontSize: 28, fontWeight: 500,
            letterSpacing: '-0.025em', lineHeight: 1.05,
          }}>
            Lists
          </h1>
          <p style={{
            margin: 0, fontSize: 14, color: 'var(--ink-muted)',
            letterSpacing: '-0.005em',
          }}>
            Sign in to pick up where you left off.
          </p>
        </div>

        <form style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
              onSubmit={(e) => e.preventDefault()}>
          <TextField label="Email" type="email" placeholder="you@example.com" autoComplete="email"/>
          <TextField label="Password" type="password" placeholder="••••••••" autoComplete="current-password"/>

          <div style={{ marginTop: 4 }}>
            <PrimaryButton full>Sign in</PrimaryButton>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── B. Index-leader (table-of-contents vibe) ────────────────────────────────

function VariantLeader() {
  return (
    <div className="app" data-theme="warm" data-font="geist" style={{
      width: '100%', height: '100%',
      background: 'var(--bg)', color: 'var(--ink)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24,
    }}>
      <div style={{
        width: '100%', maxWidth: 380,
        display: 'flex', flexDirection: 'column', gap: 28,
      }}>
        <div>
          <h1 style={{
            margin: 0, fontFamily: 'var(--font-display)',
            fontSize: 36, fontWeight: 500,
            letterSpacing: '-0.03em', lineHeight: 1,
          }}>
            Lists
          </h1>
          <p style={{
            margin: '10px 0 0', fontSize: 14, color: 'var(--ink-muted)',
            letterSpacing: '-0.005em',
          }}>
            Sign in to pick up where you left off.
          </p>
        </div>

        <form style={{ display: 'flex', flexDirection: 'column' }}
              onSubmit={(e) => e.preventDefault()}>
          {/* Email row */}
          <label style={{
            display: 'flex', alignItems: 'baseline', gap: 10,
            padding: '14px 0', borderBottom: '0.5px solid var(--line)',
          }}>
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: 11,
              color: 'var(--ink-faint)', letterSpacing: '0.04em',
              textTransform: 'uppercase', width: 64, flexShrink: 0,
            }}>
              Email
            </span>
            <span style={{
              position: 'relative', top: -3, flex: '0 0 12px', minWidth: 12,
              borderBottom: '1.5px dotted var(--line-strong)',
            }}/>
            <input
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              style={{
                flex: 1, minWidth: 0,
                appearance: 'none', border: 0, background: 'transparent',
                fontFamily: 'inherit', fontSize: 15, color: 'var(--ink)',
                outline: 'none', textAlign: 'right',
              }}
            />
          </label>

          {/* Password row */}
          <label style={{
            display: 'flex', alignItems: 'baseline', gap: 10,
            padding: '14px 0', borderBottom: '0.5px solid var(--line)',
          }}>
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: 11,
              color: 'var(--ink-faint)', letterSpacing: '0.04em',
              textTransform: 'uppercase', width: 64, flexShrink: 0,
            }}>
              Password
            </span>
            <span style={{
              position: 'relative', top: -3, flex: '0 0 12px', minWidth: 12,
              borderBottom: '1.5px dotted var(--line-strong)',
            }}/>
            <input
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
              style={{
                flex: 1, minWidth: 0,
                appearance: 'none', border: 0, background: 'transparent',
                fontFamily: 'inherit', fontSize: 15, color: 'var(--ink)',
                outline: 'none', textAlign: 'right',
              }}
            />
          </label>

          <div style={{ marginTop: 22 }}>
            <PrimaryButton full>
              Sign in
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" strokeWidth="1.75"
                   strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6"/>
              </svg>
            </PrimaryButton>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── C. Flat-on-canvas (no card, just air) ───────────────────────────────────

function VariantFlat() {
  return (
    <div className="app" data-theme="warm" data-font="geist" style={{
      width: '100%', height: '100%',
      background: 'var(--bg)', color: 'var(--ink)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24,
      position: 'relative',
    }}>
      {/* tiny corner mark */}
      <div style={{
        position: 'absolute', top: 18, left: 22,
        fontFamily: 'var(--font-mono)', fontSize: 11,
        color: 'var(--ink-faint)', letterSpacing: '0.06em',
      }}>
        ◦ Lists
      </div>

      <div style={{
        width: '100%', maxWidth: 320,
        display: 'flex', flexDirection: 'column', gap: 32,
      }}>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{
            margin: 0, fontFamily: 'var(--font-display)',
            fontSize: 44, fontWeight: 500,
            letterSpacing: '-0.035em', lineHeight: 0.95,
          }}>
            Sign in.
          </h1>
          <p style={{
            margin: '14px 0 0', fontSize: 14, color: 'var(--ink-muted)',
          }}>
            Pick up where you left off.
          </p>
        </div>

        <form style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
              onSubmit={(e) => e.preventDefault()}>
          <TextField label="Email" type="email" placeholder="you@example.com" autoComplete="email"/>
          <TextField label="Password" type="password" placeholder="••••••••" autoComplete="current-password"/>

          <div style={{ marginTop: 8 }}>
            <PrimaryButton full>Sign in</PrimaryButton>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Canvas ───────────────────────────────────────────────────────────────────

function HomepageCanvas() {
  return (
    <DesignCanvas
      title="Lists — sign-in directions"
      subtitle="Three takes on the homepage. All warm theme, Geist + JetBrains Mono."
    >
      <DCSection id="signin" title="Sign-in screen">
        <DCArtboard id="a" label="A — Centered card"   width={420} height={680}>
          <VariantCard/>
        </DCArtboard>
        <DCArtboard id="b" label="B — Index leader"    width={420} height={680}>
          <VariantLeader/>
        </DCArtboard>
        <DCArtboard id="c" label="C — Flat on canvas"  width={420} height={680}>
          <VariantFlat/>
        </DCArtboard>
      </DCSection>
    </DesignCanvas>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<HomepageCanvas/>);
