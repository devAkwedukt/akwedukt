"use client";

import { SanityImage } from "@/sanity/image/SanityImage";
import { SliderArrows } from "@/components/ui/SliderArrows";
import { SliderDots } from "@/components/ui/SliderDots";
import { useSlider } from "@/hooks/useSlider";

type ImageSlide = {
  _type: "image" | "externalImage";
  asset?: any;
  url?: string;
  alt?: string;
};

type SliderType = "normal" | "mini";

interface ImageSliderProps {
  images: ImageSlide[];
  sliderType?: SliderType;
}

export function ImageSlider({ images, sliderType = "normal" }: ImageSliderProps) {
  const slidesPerView = undefined;
  const slideWidthClass = "basis-full";

  const {
    emblaRef,
    selectedIndex,
    scrollSnaps,
    canScrollPrev,
    canScrollNext,
    scrollTo,
    scrollPrev,
    scrollNext,
  } = useSlider({ slidesPerView });

  if (!images?.length) return null;

  return (
    <div className="max-w-480 mx-auto w-full py-8 md:py-12 flex flex-col items-center gap-4">
      <div ref={emblaRef} className="w-full overflow-hidden">
        <div className="flex gap-6">
          {images.map((image, index) => (
            <div
              key={index}
              className={`${slideWidthClass} relative aspect-video w-full min-w-0 shrink-0 overflow-hidden active:cursor-grabbing`}
              style={{ flex: "0 0 100%" }}
            >
              {image._type === "image" ? (
                <SanityImage
                  image={image}
                  className="block object-cover w-full h-full object-center"
                />
              ) : (
                <img
                  src={image.url}
                  alt={image.alt || ""}
                  className="block object-cover w-full h-full object-center"
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {images.length > 1 && (canScrollPrev || canScrollNext) && (
        <div className="w-full flex items-center justify-between">
          <SliderArrows onPrev={scrollPrev} onNext={scrollNext} position="left" />
          <SliderDots
            count={scrollSnaps.length}
            selectedIndex={selectedIndex}
            onSelect={scrollTo}
          />
          <SliderArrows onPrev={scrollPrev} onNext={scrollNext} position="right" />
        </div>
      )}
    </div>
  );
}
