import { Breadcrumbs } from "@/components/breadcrumbs";
import { REVEAL } from "@/lib/ui-classes";

type ContentPageProps = {
  title: string;
  path: string;
  intro?: string;
  children: React.ReactNode;
};

/** Layout for text pages (about, privacy, terms…) with readable line length and spacing. */
export function ContentPage({ title, path, intro, children }: ContentPageProps) {
  return (
    <article className="flex max-w-3xl flex-col gap-6">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: title, path },
        ]}
      />
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
        {intro && <p className={`text-muted-foreground md:text-lg ${REVEAL}`}>{intro}</p>}
      </header>
      <div
        className={`flex flex-col gap-4 leading-relaxed [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-semibold [&_p_a]:text-primary [&_p_a]:underline-offset-4 [&_p_a:hover]:underline [&>ul]:flex [&>ul]:list-disc [&>ul]:flex-col [&>ul]:gap-1.5 [&>ul_a]:text-primary [&>ul_a:hover]:underline [&>ul>li]:ml-5 ${REVEAL}`}
      >
        {children}
      </div>
    </article>
  );
}
