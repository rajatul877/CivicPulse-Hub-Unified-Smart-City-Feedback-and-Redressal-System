package com.civicpulse.service;

import com.civicpulse.repository.UserRepository;
import com.civicpulse.repository.OfficerRepository;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.Collections;

@Service
public class UserDetailsServiceImpl implements UserDetailsService {

    private final UserRepository userRepository;
    private final OfficerRepository officerRepository;

    public UserDetailsServiceImpl(UserRepository userRepository, OfficerRepository officerRepository) {
        this.userRepository = userRepository;
        this.officerRepository = officerRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        // Try to load application users first
        try {
            com.civicpulse.entity.User user = userRepository.findByEmail(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));

            Collection<GrantedAuthority> authorities = Collections.singletonList(
                new SimpleGrantedAuthority("ROLE_" + user.getRole().name())
            );

            return new User(
                user.getEmail(),
                user.getPassword(),
                user.isActive(),
                true,
                true,
                true,
                authorities
            );
        } catch (UsernameNotFoundException ex) {
            // If not found in users, try officers
            return officerRepository.findByEmail(username)
                .map(o -> {
                Collection<GrantedAuthority> authorities = Collections.singletonList(
                    new SimpleGrantedAuthority("ROLE_" + o.getRole())
                );
                return new User(
                    o.getEmail(),
                    o.getPassword(),
                    true,
                    true,
                    true,
                    true,
                    authorities
                );
                }).orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));
        }
    }
}
