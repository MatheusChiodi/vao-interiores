import { Backdrop } from './sections/Backdrop';
import { Closing } from './sections/Closing';
import { Furnishing } from './sections/Furnishing';
import { Hero } from './sections/Hero';
import { HourTag } from './sections/HourTag';
import { Materials } from './sections/Materials';
import { Night } from './sections/Night';
import { Process } from './sections/Process';
import { Services } from './sections/Services';
import { Visit } from './sections/Visit';
import { useSmoothScroll } from './lib/scroll';

export const App = () => {
  useSmoothScroll();
  return (
    <>
      <a className="skip" href="#conteudo">Pular para o conteúdo</a>
      <Backdrop />
      <Hero />
      <main id="conteudo" tabIndex={-1}>
        <Furnishing />
        <Materials />
        <Night />
        <Services />
        <Process />
        <Visit />
      </main>
      <Closing />
      <HourTag />
    </>
  );
};
