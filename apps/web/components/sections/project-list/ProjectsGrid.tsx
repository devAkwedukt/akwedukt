import { Button } from "@/components/ui/Button";
import { SanityImage } from "@/sanity/image/SanityImage";
import type { Project } from "@/sanity/typegen";
import Link from "next/link";
import Image from "next/image";

interface ProjectsGridProps {
  projects: Project[];
  ctaText?: string;
  showSurvivalGuide?: boolean;
}

export function ProjectsGrid({
  projects,
  ctaText = "Dowiedz się więcej",
  showSurvivalGuide = false,
}: ProjectsGridProps) {
  if ((!projects || projects.length === 0) && !showSurvivalGuide) {
    return null;
  }

  return (
    <main className="max-w-480 mx-auto grid grid-cols-1 md:grid-cols-[repeat(3,minmax(0,31.25rem))] md:justify-between gap-8 mt-8 md:mt-12 items-stretch">
      {[...projects.slice(0, 4), ...(showSurvivalGuide ? [null] : []), ...projects.slice(4)].map(
        (project) =>
          project === null ? (
            <SurvivalGuideCard key="survival-guide" />
          ) : (
            <div key={project._id} className="group max-w-125 w-full flex">
              <div className="flex flex-col h-full w-full">
                {/* IMAGE OF PROJECT */}
                {!!project.mainImage ? (
                  <Link prefetch={false} href={`/project/${project.slug?.current}`}>
                    <div className="overflow-hidden">
                      <SanityImage
                        image={project.mainImage}
                        className="w-full h-75 object-cover 2xl:h-90 group-hover:scale-104 transition-transform ease duration-400 delay-20 will-change-transform"
                        alt={project.title || ""}
                      />
                    </div>
                  </Link>
                ) : (
                  <Image
                    src="/Picture_placeholder.png"
                    width={800}
                    height={600}
                    alt="Picture placeholder"
                  />
                )}

                {/* TEXT CONTENT OF PROJECT */}
                <div className="pt-6 flex flex-col grow">
                  <Link
                    prefetch={false}
                    href={`/project/${project.slug?.current}`}
                    className="heading-3 mb-2 w-fit"
                  >
                    {project.title}
                  </Link>
                  <p className="mb-6 leading-relaxed text-balance">{project.shortDescription}</p>

                  <Button
                    as="link"
                    href={`/project/${project.slug?.current}`}
                    variant="link"
                    size="medium"
                    rightIcon="arrow-right-alt"
                    className="mt-auto"
                  >
                    {ctaText}
                  </Button>
                </div>
              </div>
            </div>
          )
      )}
    </main>
  );
}

function SurvivalGuideCard() {
  const href = "/pl/survival-guide";
  return (
    <div className="group max-w-125 w-full flex">
      <div className="flex flex-col h-full w-full">
        <Link prefetch={false} href={href}>
          <div className="overflow-hidden bg-[#f5f2e9]">
            <Image
              src="/survival-guide/light.webp"
              width={688}
              height={400}
              alt="Kwidzyn Survival Guide"
              sizes="(min-width: 768px) 33vw, 100vw"
              className="w-full h-75 object-contain p-4 2xl:h-90 group-hover:scale-104 transition-transform ease duration-400 delay-20 will-change-transform"
            />
          </div>
        </Link>
        <div className="pt-6 flex flex-col grow">
          <Link prefetch={false} href={href} className="heading-3 mb-2 w-fit">
            Kwidzyn Survival Guide
          </Link>
          <p className="mb-6 leading-relaxed text-balance">
            Your practical guide to everyday life in Kwidzyn — transport, healthcare, shopping, food
            and useful local tips.
          </p>
          <Button
            as="link"
            href={href}
            variant="link"
            size="medium"
            rightIcon="arrow-right-alt"
            className="mt-auto"
          >
            Explore the guide
          </Button>
        </div>
      </div>
    </div>
  );
}
