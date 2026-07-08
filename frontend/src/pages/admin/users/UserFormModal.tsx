import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import {
  Button,
  FormField,
  Input,
  Modal,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from '@/components/ui';
import type { ManagedUser } from '@/types';

const userSchema = z.object({
  name: z.string().min(2, 'Enter a full name'),
  email: z.string().email('Enter a valid email'),
  jobTitle: z.string().min(2, 'Enter a job title'),
  department: z.string().min(2, 'Enter a department'),
  team: z.string().min(1, 'Enter a team'),
  location: z.string().min(2, 'Enter a location'),
  role: z.enum(['user', 'admin']),
});

export type UserFormValues = z.infer<typeof userSchema>;

interface UserFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present when editing; absent when creating. */
  user?: ManagedUser | undefined;
  onSubmit: (values: UserFormValues) => void;
}

const empty: UserFormValues = {
  name: '',
  email: '',
  jobTitle: '',
  department: '',
  team: '',
  location: '',
  role: 'user',
};

/**
 * UserFormModal — the create/edit user surface. Uses react-hook-form + zod
 * (the app's validation stack) inside the accessible Modal primitive. UI-only:
 * submission is optimistic and local (no API this sprint).
 */
export function UserFormModal({ open, onOpenChange, user, onSubmit }: UserFormModalProps) {
  const isEdit = Boolean(user);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UserFormValues>({ resolver: zodResolver(userSchema), defaultValues: empty });

  useEffect(() => {
    if (open) {
      reset(
        user
          ? {
              name: user.name,
              email: user.email,
              jobTitle: user.jobTitle,
              department: user.department,
              team: user.team,
              location: user.location,
              role: user.role,
            }
          : empty,
      );
    }
  }, [open, user, reset]);

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent className="max-w-xl">
        <ModalHeader>
          <ModalTitle>{isEdit ? 'Edit user' : 'Create user'}</ModalTitle>
          <ModalDescription>
            {isEdit
              ? 'Update this user’s profile, role, and organisational details.'
              : 'Invite a new employee and assign their role, department, and location.'}
          </ModalDescription>
        </ModalHeader>

        <form
          onSubmit={(e) => {
            void handleSubmit((values) => {
              onSubmit(values);
              onOpenChange(false);
            })(e);
          }}
          className="flex flex-col gap-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Full name"
              required
              error={errors.name?.message ?? ''}
              renderControl={(props) => <Input {...props} {...register('name')} placeholder="Jane Doe" />}
            />
            <FormField
              label="Email"
              required
              error={errors.email?.message ?? ''}
              renderControl={(props) => (
                <Input {...props} type="email" {...register('email')} placeholder="jane.doe@enterprise.example" />
              )}
            />
            <FormField
              label="Job title"
              required
              error={errors.jobTitle?.message ?? ''}
              renderControl={(props) => <Input {...props} {...register('jobTitle')} placeholder="Product Manager" />}
            />
            <FormField
              label="Department"
              required
              error={errors.department?.message ?? ''}
              renderControl={(props) => <Input {...props} {...register('department')} placeholder="Marketing" />}
            />
            <FormField
              label="Team"
              required
              error={errors.team?.message ?? ''}
              renderControl={(props) => <Input {...props} {...register('team')} placeholder="Brand" />}
            />
            <FormField
              label="Location"
              required
              error={errors.location?.message ?? ''}
              renderControl={(props) => <Input {...props} {...register('location')} placeholder="London, UK" />}
            />
          </div>

          <FormField
            label="Role"
            required
            hint="Admins can manage content, users, and platform settings."
            renderControl={(props) => (
              <select
                {...props}
                {...register('role')}
                className="h-10 w-full rounded-md border border-input bg-surface px-3 text-sm text-foreground shadow-xs focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <option value="user">User</option>
                <option value="admin">Administrator</option>
              </select>
            )}
          />

          <ModalFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{isEdit ? 'Save changes' : 'Create user'}</Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}
