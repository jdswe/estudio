/* The app shell seen from a feature. Features can't import the app or each other (ADR 0001),
   so the app plugs its functions in here and features call them:

   - Shell.render(): redraw the current view.
   - Shell.provide(name, fn) / Shell.command(name, ...args): a feature publishes a command
     ("tasks.form") that other features or the app can run without importing it. */
const commands = {};

const Shell = {
  render: function () { },
  route: function () { return ""; },
  provide: function (name, fn) { commands[name] = fn; },
  command: function (name) {
    var fn = commands[name];
    if (!fn) throw new Error("No command " + name);
    return fn.apply(null, Array.prototype.slice.call(arguments, 1));
  },
};

export { Shell };
