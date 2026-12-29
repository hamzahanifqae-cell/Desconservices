/* Browsers slow down the timers of a tab in the background, but not those of a worker. This one keeps the emergency alarm on time. */
setInterval(() => postMessage(0), 10000);
