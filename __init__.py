"""Hermes Usage Center. No agent tools, hooks or model calls; only `hermes usage-center`."""


def register(ctx):
    from .usage_center import cli
    ctx.register_cli_command(
        name='usage-center',
        help='Usage Center: status, background checks and phone access',
        setup_fn=cli.arguments,
        handler_fn=cli.main,
    )
