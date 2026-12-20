package com.edutech.healthcare_appointment_management_system.config;
 
import com.edutech.healthcare_appointment_management_system.jwt.JwtRequestFilter;
import com.edutech.healthcare_appointment_management_system.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.builders.AuthenticationManagerBuilder;
import org.springframework.security.config.annotation.method.configuration.EnableGlobalMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configuration.WebSecurityConfigurerAdapter;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
 
import java.util.Arrays;

/**
 * Who may call what. Requests carry a signed token (JWT) instead of a server session, so the API
 * can restart or run as several copies without signing anyone out.
 */
@Configuration
@EnableWebSecurity
@EnableGlobalMethodSecurity(prePostEnabled = true)
public class SecurityConfig extends WebSecurityConfigurerAdapter {
 
    @Autowired
    private UserService userService;
 
    @Autowired
    private JwtRequestFilter jwtRequestFilter;
 
    // Authentication (JWT + UserDetailsService)
    @Override
    protected void configure(AuthenticationManagerBuilder auth) throws Exception {
        auth.userDetailsService(userService)
            .passwordEncoder(passwordEncoder());
    }
 
    // Authorization (ROLE based access)
    @Override
    protected void configure(HttpSecurity http) throws Exception {
 
        http
            .cors().and()
            .csrf().disable()   // only needed with cookie sign-in
 
            .authorizeRequests()
 
            //  PUBLIC APIs (no token needed)
            .antMatchers(
                "/api/user/login",
                "/api/patient/register",
                "/api/doctor/register",
                "/api/receptionist/register",
                "/error"   // the page behind error answers; refusing it would turn every 404 into a 401
            ).permitAll()

            //  Profile pictures load through <img>, which cannot send a token. Their names are
            //  random UUIDs. Medical files share the folder but not the prefix, so stay protected.
            .antMatchers(HttpMethod.GET, "/uploads/profile_*").permitAll()
 
            //  PATIENT + RECEPTIONIST shared access
            .antMatchers(
                "/api/patient/profile",
                "/api/patient/doctors",
                "/api/patient/doctors/search"
            ).hasAnyRole("PATIENT", "RECEPTIONIST")
 
            //  One role per section. Whole sections, not single paths: an unlisted path or a
            //  trailing slash would otherwise fall through to "any logged-in user".
            .antMatchers("/api/patient/**").hasRole("PATIENT")
            .antMatchers("/api/doctor/**", "/api/availability/doctor/**").hasRole("DOCTOR")
            .antMatchers("/api/receptionist/**").hasRole("RECEPTIONIST")
            .antMatchers("/api/admin/**").hasRole("ADMIN")

            .antMatchers("/api/dashboard/patient/**").hasRole("PATIENT")
            .antMatchers("/api/dashboard/doctor/**").hasRole("DOCTOR")
            .antMatchers("/api/dashboard/receptionist/**").hasAnyRole("RECEPTIONIST", "ADMIN")
            .antMatchers("/api/dashboard/**").hasRole("ADMIN")

            //  Staff
            .antMatchers("/api/appointments/**").hasAnyRole("DOCTOR", "RECEPTIONIST")
            .antMatchers("/api/payments/**").hasAnyRole("RECEPTIONIST", "ADMIN")

            //  Medical records: creating is for doctors, listing is for front desk and admin.
            //  Single records and files also check ownership in MedicalRecordService.
            .antMatchers(HttpMethod.POST, "/api/medical-records/**").hasRole("DOCTOR")
            .antMatchers("/api/medical-records", "/api/medical-records/", "/api/medical-records/patient/**")
                .hasAnyRole("RECEPTIONIST", "ADMIN")

            //  Everyone may read tips and campaigns, only admins change them
            .antMatchers(HttpMethod.GET, "/api/healthtips/**", "/api/campaigns/**").authenticated()
            .antMatchers("/api/healthtips/**", "/api/campaigns/**").hasRole("ADMIN")

            //  Everything else must be authenticated
            .anyRequest().authenticated()
 
            .and()
 
            //  STATELESS (JWT)
            .sessionManagement()
            .sessionCreationPolicy(SessionCreationPolicy.STATELESS)

            .and()

            //  No token or an expired one: 401, which sends the person to the sign-in page.
            //  The default is 403, the same as "wrong role", so the site could not tell them apart.
            .exceptionHandling()
            .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED));
 
        //  JWT Filter
        http.addFilterBefore(jwtRequestFilter, UsernamePasswordAuthenticationFilter.class);
    }
 
    //  CORS Configuration (Frontend safe)
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        // Any site may call the API: it uses no cookies, so another site has no sign-in to misuse
        config.setAllowedOriginPatterns(Arrays.asList("*"));
        config.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));
        config.setAllowedHeaders(Arrays.asList("*"));
        config.setExposedHeaders(Arrays.asList("Authorization"));
        config.setAllowCredentials(true);
 
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
 
    // BCrypt is slow on purpose, which makes stolen hashes hard to guess
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
 
    // Exposed as a bean so the sign-in controller can check passwords
    @Bean
    @Override
    public AuthenticationManager authenticationManagerBean() throws Exception {
        return super.authenticationManagerBean();
    }
}
