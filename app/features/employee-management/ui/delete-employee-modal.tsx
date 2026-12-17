import Button from "~/shared/ui/button";
import Modal from "~/shared/ui/modal";
import { useTranslation } from "~/shared/lib/i18n";
import type { ManagedEmployee } from "../model/employee-management";

type DeleteEmployeeModalProps = {
  employee: ManagedEmployee | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export default function DeleteEmployeeModal({
  employee,
  isOpen,
  onClose,
  onConfirm,
}: DeleteEmployeeModalProps) {
  const { t } = useTranslation();

  return (
    <Modal
      isOpen={isOpen}
      size="sm"
      title={t("employees.deleteEmployee", "Delete employee?")}
      description={
        employee
          ? t("employees.deleteConfirmDesc", `This will permanently remove ${employee.name} from the employee list.`, { name: employee.name })
          : undefined
      }
      onClose={onClose}
    >
      <div className="flex flex-col gap-5">
        <p className="rounded-[16px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#991b1b]">
          {t("employees.cannotBeUndone", "This action cannot be undone.")}
        </p>
        <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#eef0f5] pt-5">
          <Button type="button" variant="secondary" className="w-full sm:w-auto" onClick={onClose}>
            {t("common.cancel", "Cancel")}
          </Button>
          <Button
            type="button"
            variant="danger"
            className="w-full sm:w-auto"
            onClick={onConfirm}
          >
            {t("common.delete", "Delete")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
