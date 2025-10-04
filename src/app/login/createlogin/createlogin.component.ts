import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { ServerService } from '../server.service';
import { Ilogin } from '../ilogin';

@Component({
  selector: 'app-createlogin',
  // keep false if you're using NgModule declarations
  standalone: false,
  templateUrl: './createlogin.component.html',
  styleUrls: ['./createlogin.component.css']
})
export class CreateloginComponent {
  signupForm: FormGroup;
  signinForm: FormGroup;
  hide = true;
  isActive = false; // false = Sign In panel visible, true = Sign Up panel visible

  constructor(
    private serverService: ServerService,
    private fb: FormBuilder,
    private http: HttpClient,
    private router: Router
  ) {
    this.signupForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });

    this.signinForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  // UI toggles
  toggleSignUp() { this.isActive = true; }
  toggleSignIn() { this.isActive = false; }

  // Optional: show/hide password (bind type to this flag in template)
  togglePasswordVisibility() { this.hide = !this.hide; }

  // Submit: Sign Up
  onSignUp() {
    if (this.signupForm.invalid) {
      alert('⚠️ Please fill all required fields correctly.');
      this.signupForm.markAllAsTouched();
      return;
    }

    const newUser: Ilogin = this.signupForm.value;
    this.serverService.registerUser(newUser).subscribe({
      next: () => {
        alert('✅ Registration Successful!');
        this.signupForm.reset();
        this.toggleSignIn(); // go to Sign In after register
      },
      error: (err) => {
        console.error(err);
        alert('❌ Registration Failed. Please try again.');
      }
    });
  }

  // Submit: Sign In
  onSignIn() {
    if (this.signinForm.invalid) {
      alert('⚠️ Enter valid credentials.');
      this.signinForm.markAllAsTouched();
      return;
    }

    const loginData = this.signinForm.value;
    this.http.post<any>('http://localhost:3000/api/login', loginData, { observe: 'response' })
      .subscribe({
        next: (resp) => {
          if (resp.status === 200 && resp.body) {
            alert('✅ Login Successful!');
            localStorage.setItem('loggedInUser', JSON.stringify(resp.body));
            this.router.navigate(['/dashboard'])
              .catch(err => console.error('Navigation Error:', err));
          } else {
            alert('❌ Login failed: Invalid response.');
          }
        },
        error: (err) => {
          console.error(err);
          if (err?.status === 400) {
            alert('⚠️ Wrong login details.');
          } else {
            alert('❌ Something went wrong. Please try again.');
          }
        }
      });
  }
}
