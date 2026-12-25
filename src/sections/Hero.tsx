export const Hero = () => (
  <header className="hero" data-cam="vazio" id="topo">
    <nav className="top" aria-label="Principal">
      <a className="wordmark" href="#topo" aria-label="Vão, início">Vão</a>
      <ul>
        <li><a href="#materiais">Materiais</a></li>
        <li><a href="#servicos">Serviços e preços</a></li>
        <li><a href="#onde">Onde estamos</a></li>
      </ul>
    </nav>
    <div className="hero-text">
      <h1>Toda sala começa vazia</h1>
      <p>
        A Vão é um estúdio de arquitetura de interiores. Primeiro lemos o espaço e o sol, depois escolhemos as peças.
        Role a página e mobilie esta sala, da manhã até a noite.
      </p>
      <a className="button" href="#visita">Pedir uma visita</a>
    </div>
  </header>
);
