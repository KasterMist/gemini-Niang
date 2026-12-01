// Isolated integration fixture; no account, network, input injection or audio.
using System;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
class HostFixture : Form {
    protected override bool ShowWithoutActivation { get { return true; } }
    [STAThread] static void Main(string[] args) {
        var form = new HostFixture { Text = "Gemini isolated host fixture", ShowInTaskbar = true,
            FormBorderStyle = FormBorderStyle.None, StartPosition = FormStartPosition.Manual,
            Location = new Point(100, 100), Size = new Size(800, 600) };
        var timer = new Timer { Interval = 100 };
        var started = DateTime.UtcNow; string previous = "";
        form.Shown += delegate { File.WriteAllText(args[1], form.Handle.ToInt64().ToString()); };
        timer.Tick += delegate {
            if ((DateTime.UtcNow - started).TotalSeconds > 60) { form.Close(); return; }
            string command = ""; try { if(File.Exists(args[0])) command=File.ReadAllText(args[0]).Trim(); } catch(IOException) { return; }
            if(command == previous) return; previous=command;
            switch(command) {
                case "normal": form.WindowState=FormWindowState.Normal;form.Size=new Size(800,600);form.Show();break;
                case "minimized": form.WindowState=FormWindowState.Minimized;break;
                case "small": form.WindowState=FormWindowState.Normal;form.Size=new Size(2,2);form.Show();break;
                case "hidden": form.Hide();break;
                case "close": form.Close();break;
            }
        };
        timer.Start();Application.Run(form);timer.Dispose();form.Dispose();
    }
}
