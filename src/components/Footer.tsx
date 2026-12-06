import { ArrowRight, Check } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { useCatalog } from "../lib/catalog";
import { useApp } from "../lib/store";
import { Logo } from "./ui";

export function Footer() {
  const { navigate, toast } = useApp();
  const { collections, genreList, totals, updatedLabel } = useCatalog();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!email.includes("@") || email.length < 5) {
      toast("Introduce un correo válido para la lista de demostración");
      return;
    }
    setSent(true);
    toast("Anotado en la lista de demostración");
    setEmail("");
  };

  return (
    <footer className="mt-24 border-t border-line md:mt-32">
      <div className="container-page">
        <div className="grid gap-12 py-14 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20 lg:py-20">
          <div>
            <div className="flex items-center gap-3">
              <span className="size-[5px] rounded-full bg-gold" />
              <p className="eyebrow text-gold/90">La siguiente fase</p>
            </div>
            <h2 className="mt-5 max-w-lg text-[clamp(1.9rem,3.4vw,3rem)] font-medium leading-[1.02] tracking-[-0.04em] text-bone">
              El archivo continúa.{" "}
              <span className="serif-accent text-gold">Recibe sus señales.</span>
            </h2>
            <p className="mt-4 max-w-md text-[13px] leading-relaxed text-mute">
              Una selección editorial ocasional: nuevos mundos, colecciones y notas de
              curaduría. Sin ruido. Solo historias que merecen ser recordadas.
            </p>
            <form onSubmit={submit} className="mt-7 flex max-w-md items-stretch">
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="tu@correo.com"
                aria-label="Correo electrónico para la lista de demostración"
                className="h-12 min-w-0 flex-1 border border-r-0 border-white/14 bg-white/[0.02] px-4 text-[13px] text-bone placeholder:text-mute-2 focus:border-gold/50 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Suscribirse a la lista de demostración"
                className="flex h-12 w-12 shrink-0 items-center justify-center bg-gold text-black transition-colors hover:bg-[#f0d59b]"
              >
                {sent ? <Check size={17} /> : <ArrowRight size={17} />}
              </button>
            </form>
            <p className="mt-3 text-[9.5px] text-mute-2">
              Demostración visual. No se envía correo ni se almacenan datos.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
            <FooterColumn title="Plataforma">
              {[
                { label: "Inicio", to: "/" },
                { label: "Explorar", to: "/explorar" },
                { label: "Catálogo", to: "/catalogo" },
                { label: "Géneros", to: "/generos" },
                { label: "Favoritos", to: "/favoritos" },
              ].map((link) => (
                <FooterLink key={link.to} onClick={() => navigate(link.to)}>
                  {link.label}
                </FooterLink>
              ))}
            </FooterColumn>
            <FooterColumn title="El archivo">
              {collections.slice(0, 2).map((collection) => (
                <FooterLink
                  key={collection.id}
                  onClick={() => navigate("/explorar?ver=colecciones")}
                >
                  {collection.title}
                </FooterLink>
              ))}
              {genreList.slice(0, 2).map((genre) => (
                <FooterLink
                  key={genre}
                  onClick={() => navigate(`/catalogo?genero=${encodeURIComponent(genre)}`)}
                >
                  {genre}
                </FooterLink>
              ))}
              <FooterLink onClick={() => navigate("/catalogo?orden=recientes")}>
                Nuevos episodios
              </FooterLink>
            </FooterColumn>
            <FooterColumn title="Fuentes">
              <FooterLink
                onClick={() =>
                  toast("JiruPlus: catálogo real de Latanime, con enlaces a la fuente original")
                }
              >
                JiruPlus · Latanime
              </FooterLink>
              <FooterLink
                onClick={() =>
                  toast("JiruHub Latino: 13 fichas con episodios alojados en Terabox")
                }
              >
                JiruHub Latino
              </FooterLink>
              <FooterLink onClick={() => toast(`Snapshot generado el ${updatedLabel}`)}>
                Estado del catálogo
              </FooterLink>
              <FooterLink
                onClick={() =>
                  toast(
                    `${totals?.titles.toLocaleString("es-ES") ?? "—"} títulos · ${
                      totals?.episodes.toLocaleString("es-ES") ?? "—"
                    } episodios conocidos`
                  )
                }
              >
                Cifras del archivo
              </FooterLink>
            </FooterColumn>
          </div>
        </div>

        <div className="relative select-none overflow-hidden border-t border-line pt-10">
          <div className="flex flex-col gap-5 pb-9 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Logo />
              <p className="mt-4 max-w-md text-[11.5px] leading-relaxed text-mute">
                Un archivo personal para descubrir y organizar historias. Diseñado en
                negro, marfil y oro.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[9.5px] uppercase tracking-[0.12em] text-mute-2">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-[4px] rounded-full bg-gold" />
                Catálogo real
              </span>
              <span>Metadatos de la fuente</span>
              <span>Sin reproducción alojada</span>
            </div>
          </div>
          <p
            aria-hidden="true"
            className="pointer-events-none -mb-3 select-none text-center text-[clamp(3.4rem,13vw,12rem)] font-extrabold leading-[0.8] tracking-[0.02em] text-bone/[0.045] sm:-mb-6 lg:-mb-10"
          >
            JIRUHUB
          </p>
        </div>

        <div className="flex flex-col gap-3 border-t border-line py-5 text-[9.5px] leading-relaxed text-mute-2 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 JIRUHUB. Archivo editorial independiente.</p>
          <p className="max-w-xl sm:text-right">
            No aloja ni reproduce contenido audiovisual. Los metadatos y las portadas
            pertenecen a JiruPlus (Latanime) y JiruHub Latino; cada episodio enlaza a su
            fuente original.
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-bone/80">
        {title}
      </h3>
      <ul className="mt-4 space-y-2.5">{children}</ul>
    </div>
  );
}

function FooterLink({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="text-left text-[11.5px] text-mute transition-colors duration-300 hover:text-gold"
      >
        {children}
      </button>
    </li>
  );
}
