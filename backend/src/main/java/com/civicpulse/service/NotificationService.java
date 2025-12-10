package com.civicpulse.service;

import com.civicpulse.dto.ComplaintDTO;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
public class NotificationService {

    private final List<SseEmitter> emitters = new CopyOnWriteArrayList<>();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public SseEmitter createEmitter() {
        // 0 = no timeout
        SseEmitter emitter = new SseEmitter(0L);
        this.emitters.add(emitter);

        emitter.onCompletion(() -> this.emitters.remove(emitter));
        emitter.onTimeout(() -> this.emitters.remove(emitter));
        emitter.onError((e) -> this.emitters.remove(emitter));

        return emitter;
    }

    public void notifyComplaintUpdate(ComplaintDTO complaint) {
        String payload;
        try {
            payload = objectMapper.writeValueAsString(complaint);
        } catch (JsonProcessingException e) {
            payload = "{}";
        }

        for (SseEmitter emitter : emitters) {
            try {
                SseEmitter.SseEventBuilder event = SseEmitter.event()
                        .name("complaint-update")
                        .data(payload)
                        .id(Long.toString(System.currentTimeMillis()));
                emitter.send(event);
            } catch (IOException ex) {
                emitters.remove(emitter);
            }
        }
    }
}
