export const Closing = () => (
  <footer className="closing">
    <section className="closing-room" id="onde" data-cam="fim" aria-labelledby="onde-titulo">
      <div className="closing-card">
        <h2 id="onde-titulo">Venha no fim da tarde</h2>
        <p>É quando o sol encontra a parede do fundo do estúdio. Tem café e as amostras ficam abertas na mesa.</p>
        <address>
          Rua do Pé-Direito, 0, sobreloja<br />
          Bairro Imaginário, Cidade Fictícia
        </address>
        <dl>
          <div><dt>Terça a sexta</dt><dd>10h às 19h</dd></div>
          <div><dt>Sábado</dt><dd>14h às 18h</dd></div>
          <div><dt>Domingo e segunda</dt><dd>em obra na casa dos outros</dd></div>
        </dl>
      </div>
    </section>
    <div className="signature">
      <p>Marca fictícia. Site criado por <a href="https://www.mchiodi.com">Matheus Chiodi</a>.</p>
      <a href="https://www.mchiodi.com/?contato=vao-interiores">Quero um site assim</a>
    </div>
  </footer>
);
