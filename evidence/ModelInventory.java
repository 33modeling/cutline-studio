import ghidra.app.script.GhidraScript;
import ghidra.program.model.listing.Function;
import java.io.PrintWriter;
public class ModelInventory extends GhidraScript {
 public void run() throws Exception {
  try (PrintWriter out = new PrintWriter(getScriptArgs()[0], "UTF-8")) {
   out.println("binary\t" + currentProgram.getName());
   out.println("sha256\t" + currentProgram.getExecutableSHA256());
   out.println("language\t" + currentProgram.getLanguageID());
   out.println("functions\t" + currentProgram.getFunctionManager().getFunctionCount());
   for (Function f : currentProgram.getFunctionManager().getFunctions(true))
    if (!f.getName().startsWith("FUN_")) out.println(f.getEntryPoint() + "\t" + f.getName());
  }
 }
}
