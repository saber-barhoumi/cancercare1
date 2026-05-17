import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { VALIDATION_PATTERNS, VALIDATION_RULES } from '@data/constants';

export class CustomValidators {
  static passwordStrength(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) {
        return null;
      }

      const password = control.value;
      const errors: ValidationErrors = {};

      if (password.length < VALIDATION_RULES.MIN_PASSWORD_LENGTH) {
        errors['minLength'] = true;
      }

      if (!/[a-z]/.test(password)) {
        errors['lowercase'] = true;
      }

      if (!/[A-Z]/.test(password)) {
        errors['uppercase'] = true;
      }

      if (!/\d/.test(password)) {
        errors['number'] = true;
      }

      if (!/[@$!%*?&]/.test(password)) {
        errors['special'] = true;
      }

      return Object.keys(errors).length > 0 ? errors : null;
    };
  }

  static emailFormat(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) {
        return null;
      }

      return VALIDATION_PATTERNS.EMAIL.test(control.value) ? null : { emailFormat: true };
    };
  }

  static phoneFormat(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) {
        return null;
      }

      return VALIDATION_PATTERNS.PHONE.test(control.value) ? null : { phoneFormat: true };
    };
  }

  static nameFormat(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) {
        return null;
      }

      const value = control.value;
      if (value.length < VALIDATION_RULES.MIN_NAME_LENGTH) {
        return { nameMinLength: true };
      }

      if (value.length > VALIDATION_RULES.MAX_NAME_LENGTH) {
        return { nameMaxLength: true };
      }

      return null;
    };
  }

  static passwordMatch(field1: string, field2: string): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const formGroup = control as any;
      const password = formGroup?.get(field1);
      const confirmPassword = formGroup?.get(field2);

      if (!password || !confirmPassword) {
        return null;
      }

      return password.value === confirmPassword.value ? null : { passwordMatch: true };
    };
  }
}
