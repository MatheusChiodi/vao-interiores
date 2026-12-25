import { process } from '../content';

/** Floor plan of the very room shown in 3D. One unit is one centimetre. */
const Plan = () => (
  <svg className="plan" viewBox="-70 -50 760 640" role="img" aria-labelledby="planta-titulo">
    <title id="planta-titulo">
      Planta da sala: janela à esquerda, sofá encostado na parede do fundo, tapete e mesa no centro, poltrona perto da janela, com o caminho do sol às 9h, ao meio-dia e às 17h.
    </title>
    <g className="plan-sun">
      <path d="M0 110 390 390 390 560 0 0Z" transform="translate(0 0)" className="sun-morning" />
      <path d="M0 110 190 84 190 364 0 390Z" className="sun-noon" />
      <path d="M0 110 176 0 600 0 600 15 0 390Z" className="sun-evening" />
    </g>
    <g className="plan-walls">
      <path d="M-32 110V-32H632V560H600V0H0V110Z" />
      <path d="M-32 390H0V560H-32Z" />
    </g>
    <path className="plan-window" d="M-32 110H0V390H-32ZM-22 110V390M-16 110V390" />
    <g className="plan-pieces">
      <rect x="175" y="110" width="320" height="230" className="plan-rug" />
      <rect x="263" y="10" width="224" height="92" />
      <path d="M278 34H472M375 34V102M278 10V102M472 10V102" />
      <rect x="295" y="185" width="120" height="60" />
      <g transform="translate(155 260) rotate(-28)"><rect x="-49" y="-41" width="98" height="82" /><path d="M-30 -41V41M-49 -30H49M-49 30H49" /></g>
      <circle cx="215" cy="50" r="20" /><circle cx="215" cy="50" r="3" />
      <circle cx="530" cy="55" r="16" /><circle cx="530" cy="55" r="22" strokeDasharray="4 4" />
      <circle cx="55" cy="45" r="28" />
    </g>
    <g className="plan-labels">
      <text x="375" y="68" textAnchor="middle">sofá</text>
      <text x="355" y="220" textAnchor="middle">mesa</text>
      <text x="485" y="330" textAnchor="end">tapete</text>
      <text x="155" y="265" textAnchor="middle">poltrona</text>
      <text x="205" y="490">9h</text>
      <text x="150" y="380">12h</text>
      <text x="545" y="120">17h</text>
    </g>
    <g className="plan-size">
      <path d="M0 -44V-36M600 -44V-36M0 -40H600" />
      <text x="300" y="-41" textAnchor="middle" className="plan-measure">6,00 m</text>
    </g>
  </svg>
);

export const Process = () => (
  <section className="process" data-covers aria-labelledby="processo-titulo">
    <div className="process-plan">
      <Plan />
      <p>A sala que você acabou de mobiliar, vista de cima. As faixas claras são o sol às 9h, ao meio-dia e às 17h.</p>
    </div>
    <div className="process-text">
      <h2 id="processo-titulo">Da visita à última almofada</h2>
      <ol>
        {process.map((stage) => (
          <li key={stage.title}>
            <span className="when">{stage.when}</span>
            <h3>{stage.title}</h3>
            <p>{stage.text}</p>
          </li>
        ))}
      </ol>
    </div>
  </section>
);
