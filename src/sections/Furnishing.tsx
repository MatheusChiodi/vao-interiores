import { steps } from '../content';

export const Furnishing = () => (
  <section className="furnishing" aria-labelledby="montagem">
    <h2 id="montagem" className="visually-hidden">Uma sala montada em um dia</h2>
    {steps.map((step) => (
      <article key={step.id} className={`step step-${step.side} step-${step.id}`}>
        <div className={`caption paper-${step.paper}`} data-cam={step.id} data-arrive={step.id} data-low>
          <time className="caption-hour">{step.hour}</time>
          <h3>{step.title}</h3>
          <p>{step.text}</p>
          <p className="caption-detail">{step.detail}</p>
        </div>
      </article>
    ))}
  </section>
);
