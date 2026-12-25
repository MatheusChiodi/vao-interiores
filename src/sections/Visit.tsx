import { useEffect, useRef, useState, type FormEvent } from 'react';
import { palettes, type PaletteId } from '../content';
import { setPalette, usePalette } from '../lib/palette';

const rooms = ['Sala', 'Quarto', 'Cozinha', 'Escritório', 'Casa inteira'];
const MIN = 6;
const MAX = 400;
const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

type Stage = 'form' | 'review' | 'done';
type Errors = Partial<Record<'room' | 'area' | 'name', string>>;

export const Visit = () => {
  const palette = usePalette();
  const [stage, setStage] = useState<Stage>('form');
  const [room, setRoom] = useState('');
  const [area, setArea] = useState('');
  const [name, setName] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  const size = Number(area.replace(',', '.'));
  const validSize = area.trim() !== '' && Number.isFinite(size) && size >= MIN && size <= MAX;
  const style = palettes.find(({ id }) => id === palette)!;

  // Each step moves the keyboard and the screen reader to its own title.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    heading.current?.focus();
  }, [stage]);

  const review = (event: FormEvent) => {
    event.preventDefault();
    const found: Errors = {};
    if (!room) found.room = 'Escolha o ambiente que vamos visitar.';
    if (!validSize) found.area = `Informe a metragem em números, de ${MIN} a ${MAX} m². Pode ser aproximada.`;
    if (name.trim().length < 2) found.name = 'Escreva seu nome, para sabermos por quem perguntar.';
    setErrors(found);
    const invalid = Object.keys(found)[0];
    if (invalid) {
      form.current?.querySelector<HTMLElement>(`[data-field="${invalid}"]`)?.focus();
      return;
    }
    setStage('review');
  };

  const clear = (field: keyof Errors) => setErrors((now) => ({ ...now, [field]: undefined }));

  const restart = () => {
    setRoom('');
    setArea('');
    setName('');
    setStage('form');
  };

  return (
    <section className="visit" id="visita" aria-labelledby="visita-titulo">
      <div className="visit-card" data-cam="visita">
        {stage === 'form' && (
          <form ref={form} onSubmit={review} noValidate>
            <h2 id="visita-titulo" ref={heading} tabIndex={-1}>Pedir uma visita</h2>
            <p>Quatro respostas e a gente já chega sabendo o que olhar.</p>

            <fieldset className="field" aria-describedby={errors.room ? 'erro-ambiente' : undefined}>
              <legend>Qual ambiente?</legend>
              <div className="choices">
                {rooms.map((option, i) => (
                  <label key={option} className="choice">
                    <input
                      type="radio"
                      name="ambiente"
                      value={option}
                      checked={room === option}
                      data-field={i === 0 ? 'room' : undefined}
                      onChange={() => {
                        setRoom(option);
                        clear('room');
                      }}
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
              {errors.room && <p className="error" id="erro-ambiente" role="alert">{errors.room}</p>}
            </fieldset>

            <div className="field">
              <label htmlFor="metragem">Quantos metros quadrados?</label>
              <div className="measure">
                <input
                  id="metragem"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="28"
                  value={area}
                  data-field="area"
                  aria-invalid={Boolean(errors.area)}
                  aria-describedby={errors.area ? 'erro-metragem' : 'dica-metragem'}
                  onChange={(event) => {
                    setArea(event.target.value);
                    clear('area');
                  }}
                />
                <span aria-hidden="true">m²</span>
                <p id="dica-metragem" className="hint">
                  {validSize ? `Um projeto desse tamanho custa cerca de ${reais.format(size * 180)}.` : 'Se não souber, conte os passos: 1 passo largo é quase 1 metro.'}
                </p>
              </div>
              {errors.area && <p className="error" id="erro-metragem" role="alert">{errors.area}</p>}
            </div>

            <div className="field">
              <label htmlFor="estilo">Qual matéria combina com você?</label>
              <select id="estilo" value={palette} onChange={(event) => setPalette(event.target.value as PaletteId)}>
                {palettes.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
              </select>
            </div>

            <div className="field">
              <label htmlFor="nome">Seu nome</label>
              <input
                id="nome"
                autoComplete="name"
                value={name}
                maxLength={80}
                data-field="name"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'erro-nome' : undefined}
                onChange={(event) => {
                  setName(event.target.value);
                  clear('name');
                }}
              />
              {errors.name && <p className="error" id="erro-nome" role="alert">{errors.name}</p>}
            </div>

            <button className="button" type="submit">Conferir pedido</button>
          </form>
        )}

        {stage === 'review' && (
          <div>
            <h2 id="visita-titulo" ref={heading} tabIndex={-1}>Está certo assim?</h2>
            <dl className="summary">
              <div><dt>Ambiente</dt><dd>{room}</dd></div>
              <div><dt>Metragem</dt><dd>{size.toLocaleString('pt-BR')} m²</dd></div>
              <div><dt>Matéria</dt><dd>{style.name}</dd></div>
              <div><dt>Nome</dt><dd>{name.trim()}</dd></div>
              <div><dt>Projeto estimado</dt><dd>{reais.format(size * 180)}</dd></div>
            </dl>
            <div className="actions">
              <button className="button" type="button" onClick={() => setStage('done')}>Confirmar visita</button>
              <button className="button button-quiet" type="button" onClick={() => setStage('form')}>Corrigir</button>
            </div>
          </div>
        )}

        {stage === 'done' && (
          <div>
            <h2 id="visita-titulo" ref={heading} tabIndex={-1}>Visita confirmada, {name.trim().split(/\s+/)[0]}</h2>
            <p>
              {room}, {size.toLocaleString('pt-BR')} m², em {style.name.toLowerCase()}. Num estúdio de verdade, alguém
              ligaria amanhã para combinar o horário em que o sol entra na sua janela.
            </p>
            <p className="demo">Isto é uma demonstração: a Vão não existe e nada do que você escreveu foi enviado ou guardado.</p>
            <button className="button button-quiet" type="button" onClick={restart}>Fazer outro pedido</button>
          </div>
        )}
      </div>
    </section>
  );
};
