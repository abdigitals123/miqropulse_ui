import { Component } from '@angular/core';
import { Router } from '@angular/router'; // ✅ Import Router
import { ServerService } from '../server.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
@Component({
  selector: 'app-forgot-password',
  imports: [CommonModule,FormsModule],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.css'
})
export class ForgotPasswordComponent {
email: string = '';
  newPassword: string = '';
  confirmPassword: string = '';

  constructor(
    private serverservice: ServerService,
    private router: Router // ✅ Inject Router
  ) { }

  resetPassword() {
    if (!this.email || !this.newPassword || !this.confirmPassword) {
      alert('⚠️ All fields are required');
      return;
    }

    if (this.newPassword !== this.confirmPassword) {
      alert('❌ Passwords do not match');
      return;
    }

    this.serverservice.forgotPassword(this.email, this.newPassword)
      .subscribe({
        next: (res) => {
          console.log('✅ Password reset response:', res);
          alert('🎉 Password updated successfully! Redirecting to login...');
          this.router.navigate(['/login']); // ✅ Auto redirect to login
        },
        error: (err) => {
          console.error('❌ Error resetting password:', err);
          alert(err.error.message || 'Something went wrong');
        }
      });
  }
}
