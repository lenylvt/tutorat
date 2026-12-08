import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { XIcon } from "@/web/lib/icons";
import { useState } from "react";
import type { z } from "zod";

import { groupSchema } from "@/shared/groups";
import { PersonCombobox } from "@/web/features/messages";
import { useSchool } from "@/web/features/session";
import { api } from "@/web/lib/api";
import { call } from "@/web/lib/api-call";
import { ChoiceCombobox } from "@/web/lib/controls/choice-combobox";
import { toastError, toastSuccess } from "@/web/lib/toast-error";
import { Button } from "@/web/lib/ui/button";
import { Checkbox } from "@/web/lib/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/web/lib/ui/field";
import { Input } from "@/web/lib/ui/input";
import { Label } from "@/web/lib/ui/label";
import { Spinner } from "@/web/lib/ui/spinner";

import { ScheduleEditor } from "./schedule-editor";

type GroupInput = z.infer<typeof groupSchema>;

type Student = { id: string; name: string };

type GroupFormProps = { groupId?: string; initial?: GroupInput; initialStudents?: Array<Student> };

/** Name, subject, chapters, recurrence and students. Students then accept or decline. */
export function GroupForm({ groupId, initial, initialStudents = [] }: GroupFormProps) {
  const school = useSchool();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [students, setStudents] = useState<Array<Student>>(initialStudents);

  const save = useMutation({
    mutationFn: async (input: GroupInput) =>
      groupId
        ? call(api.api.groups[":id"].$put({ param: { id: groupId }, json: input })).then(
            () => groupId,
          )
        : call(api.api.groups.$post({ json: input })).then((group) => group.id),
    onSuccess: (id) => {
      toastSuccess(
        groupId ? "Groupe enregistré" : "Groupe créé",
        "Les élèves invités sont prévenus.",
      );

      void navigate({ to: "/groupes/$groupId", params: { groupId: id } });
    },
    onError: (error) => toastError(error),
    onSettled: async () => queryClient.invalidateQueries({ queryKey: ["groups"] }),
  });

  const defaultValues: GroupInput = initial ?? {
    name: "",
    subjectId: "",
    chapterIds: [],
    schedules: [],
    studentIds: [],
  };

  const form = useForm({
    defaultValues,
    validators: { onSubmit: groupSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ ...value, studentIds: students.map((student) => student.id) });
    },
  });

  return (
    <form
      className="flex flex-col gap-5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();

        void form.handleSubmit();
      }}
    >
      <form.Field name="name">
        {(field) => {
          const message = field.state.meta.errors[0]?.message;

          return (
            <Field invalid={message !== undefined}>
              <FieldLabel>Nom du groupe</FieldLabel>
              <Input
                maxLength={60}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                placeholder="Maths du lundi"
                value={field.state.value}
              />
              {message && <FieldError match>{message}</FieldError>}
            </Field>
          );
        }}
      </form.Field>
      <form.Field name="subjectId">
        {(field) => {
          const message = field.state.meta.errors[0]?.message;

          return (
            <Field invalid={message !== undefined}>
              <FieldLabel>Matière</FieldLabel>
              <ChoiceCombobox
                ariaLabel="Matière"
                onChange={(subjectId) => {
                  field.handleChange(subjectId);

                  form.setFieldValue("chapterIds", []);
                }}
                options={school.subjects
                  .filter((subject) => subject.active)
                  .map((subject) => ({ value: subject.id, label: subject.name }))}
                placeholder="Choisir une matière"
                value={field.state.value === "" ? null : field.state.value}
              />
              {message && <FieldError match>{message}</FieldError>}
            </Field>
          );
        }}
      </form.Field>
      <form.Subscribe selector={(state) => state.values.subjectId}>
        {(subjectId) =>
          subjectId !== "" && (
            <form.Field name="chapterIds">
              {(field) => (
                <fieldset className="flex max-h-72 flex-col gap-1 overflow-y-auto rounded-xl border p-3">
                  <legend className="px-1 font-medium">Chapitres</legend>
                  {school.chapters
                    .filter(
                      (chapter) =>
                        chapter.subjectId === subjectId &&
                        chapter.active &&
                        (chapter.level === "2nde" || chapter.level === "1re"),
                    )
                    .map((chapter) => (
                      <Label
                        className="flex min-h-11 items-center gap-3 font-normal"
                        key={chapter.id}
                      >
                        <Checkbox
                          checked={field.state.value.includes(chapter.id)}
                          onCheckedChange={(isOn) =>
                            field.handleChange(
                              isOn
                                ? [...field.state.value, chapter.id]
                                : field.state.value.filter((id) => id !== chapter.id),
                            )
                          }
                        />
                        <span>
                          {chapter.title}{" "}
                          <span className="text-muted-foreground">
                            ({chapter.level === "2nde" ? "2nde" : "1re"})
                          </span>
                        </span>
                      </Label>
                    ))}
                </fieldset>
              )}
            </form.Field>
          )
        }
      </form.Subscribe>
      <form.Field name="schedules">
        {(field) => {
          const message = field.state.meta.errors[0]?.message;

          return (
            <div className="flex flex-col gap-2">
              <Label>Récurrence</Label>
              <ScheduleEditor onChange={field.handleChange} schedules={field.state.value} />
              {message && <p className="text-destructive-foreground text-sm">{message}</p>}
            </div>
          );
        }}
      </form.Field>
      <div className="flex flex-col gap-2">
        <Label>Élèves</Label>
        {students.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {students.map((student) => (
              <li
                className="flex items-center gap-1 rounded-full border py-0.5 ps-3 pe-1"
                key={student.id}
              >
                {student.name}
                <Button
                  aria-label={`Retirer ${student.name}`}
                  onClick={() =>
                    setStudents(students.filter((candidate) => candidate.id !== student.id))
                  }
                  size="icon-xs"
                  variant="ghost"
                >
                  <XIcon aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <PersonCombobox
          label="Inviter un élève"
          onPick={(person) =>
            setStudents((current) =>
              current.some((student) => student.id === person.id) ? current : [...current, person],
            )
          }
          role="student"
        />
      </div>
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button disabled={isSubmitting} size="lg" type="submit">
            {isSubmitting && <Spinner aria-hidden="true" />}
            {groupId ? "Enregistrer le groupe" : "Créer le groupe"}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
