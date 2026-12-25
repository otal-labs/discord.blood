package main

import (
	"fmt"
	"os"
	"strconv"
	"strings"
	"syscall"
	"time"

	"github.com/bwmarrin/discordgo"
)

func cpuMs() float64 {
	var u syscall.Rusage
	syscall.Getrusage(syscall.RUSAGE_SELF, &u)
	return float64(u.Utime.Nano()+u.Stime.Nano()) / 1e6
}

func main() {
	api := "http://127.0.0.1:" + os.Getenv("PORT") + "/api/v9/"
	discordgo.EndpointGateway = api + "gateway"
	discordgo.EndpointGatewayBot = api + "gateway/bot"
	discordgo.EndpointChannels = api + "channels/"
	s, _ := discordgo.New("Bot MTEw.bench.token")
	s.Identify.Intents = discordgo.IntentsGuilds | discordgo.IntentsGuildMessages | discordgo.IntentsGuildPresences | discordgo.IntentMessageContent
	// In order on one goroutine, as the other libraries deliver them; the default starts a goroutine per event.
	s.SyncEvents = true
	var started time.Time
	var cpu float64
	seen := 0
	s.AddHandler(func(s *discordgo.Session, m *discordgo.MessageCreate) {
		if m.Content == "!start" {
			started, cpu = time.Now(), cpuMs()
			if os.Getenv("SCENARIO") != "rest" {
				return
			}
			for count, _ := strconv.Atoi(os.Getenv("COUNT")); seen < count; seen++ {
				if _, err := s.ChannelMessageSend(m.ChannelID, "Pong!"); err != nil {
					panic(err)
				}
			}
		} else if m.Content != "!done" {
			if m.Author.Username != "" && m.Content != "" {
				seen++
			}
			return
		}
		status, _ := os.ReadFile("/proc/self/status")
		peak := strings.Fields(strings.SplitN(string(status), "VmHWM:", 2)[1])[0]
		fmt.Printf("{\"wall_ms\":%f,\"cpu_ms\":%f,\"total_cpu_ms\":%f,\"peak_kb\":%s,\"seen\":%d}\n", float64(time.Since(started).Microseconds())/1e3, cpuMs()-cpu, cpuMs(), peak, seen)
		os.Exit(0)
	})
	if err := s.Open(); err != nil {
		panic(err)
	}
	select {}
}
