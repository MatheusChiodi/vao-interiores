import { palettes } from '../content';
import { setPalette, usePalette } from '../lib/palette';

export const Materials = () => {
  const current = usePalette();
  const palette = palettes.find(({ id }) => id === current)!;
  return (
    <section className="materials" id="materiais" data-cam="materiais" aria-labelledby="materiais-titulo">
      <div className="board">
        <h2 id="materiais-titulo">Mesma sala, outra matéria</h2>
        <p>Troque o tecido e a parede. A luz continua a mesma, e é ela que muda tudo.</p>
        <fieldset>
          <legend className="visually-hidden">Paleta de materiais da sala</legend>
          {palettes.map((option) => (
            <label key={option.id} className="swatch">
              <input
                type="radio"
                name="paleta"
                value={option.id}
                checked={option.id === current}
                onChange={() => setPalette(option.id)}
              />
              <span className="swatch-colors" aria-hidden="true">
                {option.materials.map(({ color }) => <i key={color} style={{ background: color }} />)}
              </span>
              <span className="swatch-name">{option.name}</span>
            </label>
          ))}
        </fieldset>
        <div className="board-detail" aria-live="polite">
          <p>{palette.summary}</p>
          <ul>
            {palette.materials.map(({ label }) => <li key={label}>{label}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
};
