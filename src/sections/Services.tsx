import { services } from '../content';

export const Services = () => (
  <section className="services" id="servicos" data-cam="servicos" aria-labelledby="servicos-titulo">
    <div className="sheet">
      <h2 id="servicos-titulo">O que fazemos e quanto custa</h2>
      <ul className="price-list">
        {services.map((service) => (
          <li key={service.name}>
            <h3>{service.name}</h3>
            <p>{service.text}</p>
            <p className="price">
              <strong>{service.price}</strong> <span>{service.unit}</span>
            </p>
            <p className="price-time">{service.time}</p>
          </li>
        ))}
      </ul>
      <p className="note">Preços de exemplo. A primeira visita é cobrada e volta como desconto se o projeto seguir.</p>
    </div>
  </section>
);
