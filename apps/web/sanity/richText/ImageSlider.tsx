import { SanityImage } from "@/sanity/image/SanityImage";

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

export function ImageSlider({ images }: ImageSliderProps) {
  if (!images?.length) return null;

  return (
    <div className="mx-auto w-full max-w-480 py-8 md:py-12">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-6">
        {images.map((image, index) => (
          <div key={index} className="aspect-[4/3] overflow-hidden rounded-lg bg-gray-100">
            {image._type === "image" ? (
              <SanityImage
                image={image}
                className="block h-full w-full object-contain object-center"
              />
            ) : (
              <img
                src={image.url}
                alt={image.alt || ""}
                className="block h-full w-full object-contain object-center"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
