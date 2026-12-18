import { translateValidationMessage, useTranslation } from "~/shared/lib/i18n";

type FieldErrorProps = {
  message?: string;
};

export default function FieldError({ message }: FieldErrorProps) {
  const { t } = useTranslation();
  if (!message) {
    return null;
  }

  return (
    <p className="mt-2 text-sm text-red-600">
      {translateValidationMessage(message, t)}
    </p>
  );
}
