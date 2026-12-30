package com.makemytrip.makemytrip.security;

import io.jsonwebtoken.Claims;
import com.makemytrip.makemytrip.models.User;
import com.makemytrip.makemytrip.services.AuthSessionService;
import com.makemytrip.makemytrip.services.UserServices;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String COOKIE_NAME = "MKT_AUTH";

    private final JwtUtil jwtUtil;
    private final AuthSessionService authSessionService;
    private final UserServices userServices;

    public JwtAuthenticationFilter(JwtUtil jwtUtil, AuthSessionService authSessionService, UserServices userServices) {
        this.jwtUtil = jwtUtil;
        this.authSessionService = authSessionService;
        this.userServices = userServices;
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {

        String token = readToken(request.getCookies());
        if (token != null) {
            Claims claims = jwtUtil.parseAndValidate(token);

            if (claims != null
                    && authSessionService.isActive(claims.getId(), claims.getSubject())
                    && SecurityContextHolder.getContext().getAuthentication() == null) {

                String userId = claims.getSubject();
                User account = userServices.findById(userId);
                if (account != null && account.isActive()) {
                    String roll = account.getRoll() == null || account.getRoll().isBlank() ? "USER" : account.getRoll();
                    String authority = "ROLE_" + roll.toUpperCase();

                    UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                            userId,
                            null,
                            List.of(new SimpleGrantedAuthority(authority))
                    );
                    authentication.setDetails(claims.getId());
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                }
            }
        }

        filterChain.doFilter(request, response);
    }

    private String readToken(Cookie[] cookies) {
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (COOKIE_NAME.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }
}
