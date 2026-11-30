const ADVENTURES = [
  { src: '/images/adv-1.avif', caption: 'On the way to Elbrus' },
  { src: '/images/adv-2.webp', caption: 'Ready for the top' },
  { src: '/images/adv-3.webp', caption: 'Almost there' },
  { src: '/images/adv-4.avif', caption: 'I believe I can fly' },
  { src: '/images/adv-5.jpg', caption: 'Youth ministry' },
  { src: '/images/adv-9.jpg', caption: 'On a football match' },
];

export default function About() {
  return (
    <>
      <div className="hero about-hero">
        <img src="/images/mifa.webp" alt="The KOH family" />
        <article>
          <p>
            I am Kemonaho Christensen Esaie KOH, though I go by Christensen and these are my wife, Maria, and our son,
            James. My story began in Abidjan, Ivory Coast, where I grew up as the youngest of five children.
            <br />
            <br />
            My wife and I share a deep passion for education. We both work as English tutors at KOH Speakers, a role we
            find incredibly rewarding. There is a special kind of joy in helping others master a new language and
            watching their confidence grow. It’s a job we truly enjoy, and it keeps us constantly learning alongside our
            students.
            <br />
            <br />
            These days, I am balancing our teaching work with my studies at BYU-Idaho, where I am majoring in Software
            Development. My goal is to combine my love for learning with technology to create tools that make a
            positive impact on people’s lives.
          </p>
        </article>
      </div>

      <section className="history">
        <h1>My country</h1>
        <div className="history-content">
          <p>
            Ivory Coast, is a nation in western Africa bordered by Mali, Burkina Faso, Ghana, Liberia, and Guinea, with
            the Gulf of Guinea to its south. The country features diverse landscapes, including a coastal fringe with
            lagoons, an equatorial forest zone, a cultivated forest area, and a northern savanna region.
            <br />
            The economy is largely based on agriculture, with cocoa and coffee being major exports, making Ivory Coast
            the world's leading cocoa producer. Abidjan serves as the chief port and de facto capital, a vital shipping
            and financial hub for West Africa, while Yamoussoukro is the official administrative capital.
          </p>
          <img src="/images/flag.jpg" loading="lazy" alt="Flag of Ivory Coast" />
          <p>
            Abidjan is a city on the southern Atlantic coast of Côte d'Ivoire, in West Africa. It's the country’s major
            urban center, with skyscrapers rising above the Ébrié Lagoon. Modern landmarks include La Pyramide, a
            ziggurat-like building. St. Paul's Cathedral is a swooping structure tethered to a massive cross. Artwork,
            cultural relics and handicrafts are on display at Le Musée des Civilisations de Côte d'Ivoire.
          </p>
        </div>
      </section>

      <section className="adventure">
        <h2>When we are not teaching English...</h2>
        <div className="adventure-grid">
          {ADVENTURES.map((a) => (
            <figure key={a.src}>
              <img src={a.src} loading="lazy" alt={a.caption} />
              <figcaption>{a.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
