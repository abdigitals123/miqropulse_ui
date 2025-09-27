import { Component } from '@angular/core';
import { ServerService } from '../server.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { Ilogin } from '../ilogin';


@Component({
  selector: 'app-createlogin',
    standalone: false,
  templateUrl: './createlogin.component.html',
  styleUrl: './createlogin.component.css'
})
export class CreateloginComponent {

  signupForm: FormGroup;
  signinForm: FormGroup;
  hide = true;
  isActive = false;

  constructor(
    private serverService: ServerService,
    private fb: FormBuilder,
    private http: HttpClient,
    private router: Router
  ) {
    this.signupForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });

    this.signinForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  toggleSignUp() {
    this.isActive = true;
  }

  toggleSignIn() {
    this.isActive = false;
  }

  onSignUp() {
    if (this.signupForm.valid) {
      const newUser: Ilogin = this.signupForm.value;

      this.serverService.registerUser(newUser).subscribe({
        next: (response) => {
          alert('Registration Successful!');
          this.signupForm.reset();
          this.toggleSignIn();
        },
        error: (err) => {
          alert('Registration Failed!');
          console.error(err);
        }
      });
    } else {
      alert('⚠️ Please fill all required fields correctly.');
    }
  }

  onSignIn() {
    if (this.signinForm.valid) {
      const loginData = this.signinForm.value;

      this.http.post<any>(
        'http://localhost:3000/api/login',
        loginData,
        { observe: 'response' }
      ).subscribe({
        next: (response) => {
          if (response.status === 200 && response.body) {
            alert('✅ Login Successful!');
            localStorage.setItem('loggedInUser', JSON.stringify(response.body));

            this.router.navigate(['/dashboard']).then(() => {
              console.log('✅ Redirected to Dashboard');
            }).catch(err => {
              console.error('❌ Navigation Error:', err);
            });
          } else {
            alert('❌ Login failed: Invalid response.');
          }
        },
        error: (err) => {
          if (err.status === 400) {
            alert('⚠️ Wrong login details.');
          } else {
            alert('❌ Something went wrong.');
          }
          console.error(err);
        }
      });
    } else {
      alert('⚠️ Enter valid credentials.');
    }
  }

  togglePasswordVisibility() {
    this.hide = !this.hide;
  }
}
