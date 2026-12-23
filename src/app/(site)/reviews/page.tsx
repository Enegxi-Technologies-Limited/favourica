import type { Metadata } from "next";
import { pageMetadata } from "@/config/seo";
import { RatingLine, ReviewWall } from "@/components/site/reviews";
import { ButtonLink } from "@/components/ui/button";
import { Container, PageHeader } from "@/components/ui/primitives";
import { getPublishedReviews } from "@/server/reviews";

export const metadata: Metadata = pageMetadata({
  title: "Reviews from braiding clients in Derby & Burton",
  description: "What clients say about their knotless, box and Fulani braids at Favourica, at the studio and at home in Derby & Burton.",
  path: "/reviews",
});

export default async function ReviewsPage() {
  const { reviews, summary } = await getPublishedReviews();
  return (
    <>
      <PageHeader title="In our clients' words" intro={summary ? <RatingLine summary={summary} /> : reviews.length > 0 ? "Real reviews from people who've sat in the chair, at the studio and at home." : "Reviews are on their way."} />
      <Container className="py-10 sm:py-14">
        {reviews.length > 0 && <ReviewWall reviews={reviews} />}
        <ButtonLink href="/book" className="mt-6">
          Book your style
        </ButtonLink>
      </Container>
    </>
  );
}
