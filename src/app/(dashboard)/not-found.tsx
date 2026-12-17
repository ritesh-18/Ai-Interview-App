import { ButtonLink, Card, EmptyState } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <Card>
      <EmptyState
        title="Not found"
        description="This applicant or interview doesn't exist, or it was deleted."
        action={<ButtonLink href="/">Back to dashboard</ButtonLink>}
      />
    </Card>
  );
}
