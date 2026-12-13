import "./turntable.css";

export function Turntable({
  spinning = false,
  dial,
}: {
  spinning?: boolean;
  dial?: React.ReactNode;
}) {
  return (
    <span
      className="deck"
      aria-hidden={dial ? undefined : true}
      data-spinning={spinning}
    >
      <span className="chassis">
        <span className="wood" />
        <span className="face">
          <b aria-hidden="true" className="model">
            JukeRoom <small>JR–01</small>
          </b>
          <span aria-hidden="true" className="platter">
            <span className="lp">
              <span className="label">
                <b>JukeRoom</b>
                <span>STEREO</span>
              </span>
              <i className="pin" />
            </span>
          </span>
          <span className="motor">
            <i />
          </span>
          <span aria-hidden="true" className="speed">
            33 <i /> 45
          </span>
          <span className="fader" />
          {dial ?? <span className="dial" />}
          <span className="pivot" />
          <span className="arm">
            <svg viewBox="0 0 120 310" fill="none">
              {["#161614", "#807d77", "#ddd9ce", "#fffef8", "#aaa69d"].map(
                (stroke, i) => (
                  <path
                    key={stroke}
                    d="M90 40V184Q90 208 73 222L27 261"
                    stroke={stroke}
                    strokeWidth={13 - i * 2}
                    transform={`translate(${[0, 0, -1, -2, 1][i]} 0)`}
                  />
                ),
              )}
              <path d="m46 243-35 31" stroke="#181814" strokeWidth="24" />
              <path d="m42 240-34 30" stroke="#54544e" strokeWidth="12" />
              <path
                d="m30 255 29 22"
                stroke="#262622"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path d="m16 267-10 9" stroke="#f35221" strokeWidth="18" />
            </svg>
            <i />
          </span>
        </span>
      </span>
    </span>
  );
}
