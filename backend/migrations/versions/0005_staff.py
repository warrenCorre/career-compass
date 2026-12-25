"""staff accounts"""

import sqlalchemy as sa
from alembic import op

revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Everyone who already has an account is an admin. New accounts always say which they are.
    op.add_column(
        "admins", sa.Column("role", sa.String(10), nullable=False, server_default="admin")
    )
    op.alter_column("admins", "role", server_default=None)
    op.alter_column("admins", "password_hash", nullable=True)
    op.add_column("admins", sa.Column("invite_hash", sa.String(64)))
    op.add_column("admins", sa.Column("invite_expires_at", sa.DateTime(timezone=True)))
    op.create_unique_constraint(op.f("uq_admins_invite_hash"), "admins", ["invite_hash"])


def downgrade() -> None:
    # The older version can't tell staff from admins, so it must not keep them.
    op.execute("DELETE FROM admins WHERE role <> 'admin'")
    op.drop_constraint(op.f("uq_admins_invite_hash"), "admins")
    op.drop_column("admins", "invite_expires_at")
    op.drop_column("admins", "invite_hash")
    op.alter_column("admins", "password_hash", nullable=False)
    op.drop_column("admins", "role")
